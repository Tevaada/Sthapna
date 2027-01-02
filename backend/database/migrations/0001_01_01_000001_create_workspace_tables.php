<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('workspaces', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('owner_user_id');
            $table->string('name', 60);
            $table->string('description', 300)->default('');
            $table->unsignedBigInteger('version')->default(1);
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('updated_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->index('owner_user_id');

            $table->foreign('owner_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        Schema::create('workspace_memberships', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('workspace_id');
            $table->unsignedBigInteger('user_id');
            $table->dateTime('joined_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['workspace_id', 'user_id']);
            $table->index(['user_id', 'workspace_id']);

            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
            $table->foreign('user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        Schema::create('workspace_invitations', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->unsignedBigInteger('workspace_id')->primary();
            $table->binary('code_lookup', 32, fixed: true);
            $table->text('encrypted_code');
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('expires_at', 6)->nullable();
            $table->dateTime('revoked_at', 6)->nullable();

            $table->unique('code_lookup');

            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('workspace_invitations');
        Schema::dropIfExists('workspace_memberships');
        Schema::dropIfExists('workspaces');
    }
};
