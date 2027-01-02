<?php

namespace App\Services;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WorkspaceMutation
{
    public function run(Request $request, array $input, Closure $operation, int $status): ?string
    {
        $key = $request->header('Idempotency-Key');
        if (! is_string($key) || ! preg_match('/\A[A-Za-z0-9._:-]{1,128}\z/', $key)) {
            throw ValidationException::withMessages(['idempotencyKey' => 'Provide a valid Idempotency-Key header.']);
        }
        ksort($input);
        $scope = $request->method().':'.$request->path();
        $digest = hash_hmac('sha256', json_encode($input, JSON_THROW_ON_ERROR), config('app.key'), true);

        return DB::transaction(function () use ($request, $key, $scope, $digest, $operation, $status) {
            $actor = User::whereKey($request->user('web')->id)->lockForUpdate()->firstOrFail();
            abort_if($actor->disabled_at !== null, 401);
            $receipt = DB::table('mutation_receipts')->where([
                'actor_user_id' => $actor->id, 'scope_key' => $scope, 'idempotency_key' => $key,
            ]);
            // Avoid opening a repeatable-read snapshot before the workspace lock.
            $record = (clone $receipt)->lockForUpdate()->first();
            if ($record) {
                abort_unless(hash_equals($record->request_digest, $digest), 409, 'The idempotency key was used with different input.');
                abort_if(now()->greaterThanOrEqualTo($record->expires_at), 409, 'The replay window expired. Reconcile the original request.');

                return $record->result_id === null ? null : (string) $record->result_id;
            }

            $id = $operation($actor);
            $receipt->insert([
                'actor_user_id' => $actor->id, 'scope_key' => $scope, 'idempotency_key' => $key,
                'request_digest' => $digest, 'result_kind' => $request->route()->getName(),
                'result_id' => $id, 'response_status' => $status, 'expires_at' => now()->addDay(),
            ]);

            return $id;
        }, 3);
    }
}
