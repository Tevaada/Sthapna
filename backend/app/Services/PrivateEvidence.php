<?php

namespace App\Services;

use App\Models\File;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class PrivateEvidence
{
    public const MAX_BYTES = 10 * 1024 * 1024;

    private const TYPES = [
        'pdf' => ['application/pdf'],
        'doc' => ['application/msword', 'application/x-ole-storage', 'application/CDFV2'],
        'xls' => ['application/vnd.ms-excel', 'application/x-ole-storage', 'application/CDFV2'],
        'ppt' => ['application/vnd.ms-powerpoint', 'application/x-ole-storage', 'application/CDFV2'],
        'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip'],
        'xlsx' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip'],
        'pptx' => ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip'],
        'png' => ['image/png'], 'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'], 'webp' => ['image/webp'],
        'zip' => ['application/zip', 'application/x-zip-compressed'],
    ];

    private const TEXT_EXTENSIONS = ['txt', 'csv', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'json', 'php', 'sql', 'md'];

    private const TEXT_TYPES = [
        'text/plain', 'text/csv', 'text/html', 'text/css', 'text/javascript', 'text/x-php', 'text/x-c',
        'application/javascript', 'application/json', 'application/x-httpd-php', 'application/x-php', 'application/sql',
    ];

    public function inspect(UploadedFile $upload): array
    {
        $name = $upload->getClientOriginalName();
        $size = $upload->getSize();
        $type = $upload->getMimeType();
        $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        $allowed = self::TYPES[$extension] ?? (in_array($extension, self::TEXT_EXTENSIONS, true) ? self::TEXT_TYPES : []);
        if (! $upload->isValid() || ! is_int($size) || $size < 1 || $size > self::MAX_BYTES
            || mb_strlen($name) > 255 || preg_match('~[/\\\\\x00-\x1f\x7f]~', $name)
            || strrpos($name, '.') === 0 || ! in_array($type, $allowed, true)) {
            throw ValidationException::withMessages(['attachments' => 'An attachment has an invalid name, type or size.']);
        }
        $hash = hash_file('sha256', $upload->getPathname());
        abort_if($hash === false, 503, 'Evidence storage is unavailable.');

        return ['name' => $name, 'size' => $size, 'type' => $type, 'digest' => $hash];
    }

    public function stage(UploadedFile $upload, array $metadata, array &$staged): File
    {
        $key = 'evidence/'.bin2hex(random_bytes(32));
        $file = new File;
        $file->forceFill([
            'storage_key' => $key, 'original_name' => $metadata['name'], 'media_type' => $metadata['type'],
            'size_bytes' => $metadata['size'], 'sha256' => hex2bin($metadata['digest']),
            'state' => 'staged', 'cleanup_after' => now()->addHour(),
        ])->save();
        $staged[] = $file->id;
        $stream = fopen($upload->getPathname(), 'rb');
        abort_if($stream === false, 503, 'Evidence storage is unavailable.');
        try {
            $this->disk()->writeStream($key, $stream);
            $this->verifiedBytes($file);
        } catch (Throwable) {
            abort(503, 'Evidence storage is unavailable.');
        } finally {
            fclose($stream);
        }

        return $file;
    }

    public function verifiedBytes(File $file): string
    {
        abort_unless(preg_match('~\Aevidence/[a-f0-9]{64}\z~', $file->storage_key)
            && $file->size_bytes > 0 && $file->size_bytes <= self::MAX_BYTES, 404);
        try {
            $stream = $this->disk()->readStream($file->storage_key);
            if (! is_resource($stream)) {
                abort(404);
            }
            try {
                $bytes = stream_get_contents($stream, $file->size_bytes + 1);
            } finally {
                fclose($stream);
            }
        } catch (Throwable) {
            abort(404, 'Evidence is unavailable.');
        }
        abort_unless(is_string($bytes) && strlen($bytes) === $file->size_bytes
            && hash_equals($file->sha256, hash('sha256', $bytes, true)), 404, 'Evidence is unavailable.');

        return $bytes;
    }

    public function discard(int|string $id, bool $expiredOnly = false): void
    {
        DB::transaction(function () use ($id, $expiredOnly): void {
            $query = File::whereKey($id)->whereIn('state', $expiredOnly ? ['staged', 'purge_pending'] : ['staged']);
            if ($expiredOnly) {
                $query->where('cleanup_after', '<=', now());
            }
            $file = $query->lockForUpdate()->first();
            if (! $file || $file->attachment()->exists() || $file->resource()->exists()
                || ! preg_match('~\Aevidence/[a-f0-9]{64}\z~', $file->storage_key)) {
                return;
            }
            $disk = $this->disk();
            if (! $disk->delete($file->storage_key)) {
                throw new \RuntimeException('Evidence cleanup could not remove bytes.');
            }
            $file->delete();
        });
    }

    private function disk(): FilesystemAdapter
    {
        abort_unless(config('filesystems.disks.evidence.root'), 503, 'Evidence storage is unavailable.');

        return Storage::disk('evidence');
    }
}
