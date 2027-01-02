<?php

namespace App\Http\Requests;

use Illuminate\Http\Request;

class VersionPrecondition
{
    public static function read(Request $request): int
    {
        $value = $request->header('If-Match');
        abort_if($value === null, 428, 'Supply the current version in If-Match.');
        abort_unless(preg_match('/\A"([1-9][0-9]{0,17})"\z/', $value, $matches), 422, 'Invalid If-Match version.');

        return (int) $matches[1];
    }

    public static function check(int $current, int $expected): void
    {
        abort_unless($current === $expected, 412, 'The resource version has changed.');
    }
}
