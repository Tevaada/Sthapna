<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;

/** @extends Factory<User> */
class UserFactory extends Factory
{
    private static ?string $password = null;

    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'password' => self::$password ??= Hash::make(bin2hex(random_bytes(32))),
            'global_role' => 'student',
        ];
    }

    public function teacher(): static
    {
        return $this->state(['global_role' => 'teacher']);
    }
}
