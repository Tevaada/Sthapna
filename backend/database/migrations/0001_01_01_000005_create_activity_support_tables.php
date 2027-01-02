<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_activities', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('actor_user_id');
            $table->string('event_type', 48)->collation('utf8mb4_0900_bin');
            $table->json('changes');
            $table->dateTime('occurred_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->index(['task_id', 'occurred_at', 'id']);
            $table->index(['task_id', 'event_type', 'occurred_at', 'id']);
            $table->index('actor_user_id');

            $table->foreign('task_id')
                ->references('id')->on('tasks')->cascadeOnDelete();
            $table->foreign('actor_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        Schema::create('notification_reads', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('workspace_id');
            $table->binary('notice_key', 32, fixed: true);
            $table->dateTime('read_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->primary(['user_id', 'workspace_id', 'notice_key']);
            $table->index(['workspace_id', 'user_id']);

            $table->foreign('user_id')
                ->references('id')->on('users')->cascadeOnDelete();
            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('mutation_receipts', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('actor_user_id');
            $table->string('scope_key', 191)->collation('utf8mb4_0900_bin');
            $table->string('idempotency_key', 128)->collation('utf8mb4_0900_bin');
            $table->binary('request_digest', 32, fixed: true);
            $table->string('result_kind', 48)->collation('utf8mb4_0900_bin');
            $table->unsignedBigInteger('result_id')->nullable();
            $table->unsignedSmallInteger('response_status');
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('expires_at', 6);

            $table->unique(['actor_user_id', 'scope_key', 'idempotency_key']);
            $table->index('expires_at');

            $table->foreign('actor_user_id')
                ->references('id')->on('users')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mutation_receipts');
        Schema::dropIfExists('notification_reads');
        Schema::dropIfExists('task_activities');
    }
};
