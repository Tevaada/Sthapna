<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('submissions', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('submitted_by_user_id');
            $table->unsignedInteger('attempt_number');
            $table->string('notes', 2000)->default('');
            $table->dateTime('submitted_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['task_id', 'submitted_by_user_id', 'attempt_number']);
            $table->index(['task_id', 'submitted_at', 'id']);
            $table->index(['submitted_by_user_id', 'submitted_at', 'id']);

            $table->foreign('task_id')
                ->references('id')->on('tasks')->cascadeOnDelete();
            $table->foreign('submitted_by_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        DB::statement('ALTER TABLE submissions ADD CONSTRAINT submissions_valid_values CHECK (attempt_number >= 1)');

        Schema::create('submission_links', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('submission_id');
            $table->unsignedTinyInteger('position');
            $table->string('url', 2048);
            $table->binary('url_digest', 32, fixed: true);

            $table->unique(['submission_id', 'position']);
            $table->unique(['submission_id', 'url_digest']);

            $table->foreign('submission_id')
                ->references('id')->on('submissions')->cascadeOnDelete();
        });

        DB::statement('ALTER TABLE submission_links ADD CONSTRAINT submission_links_valid_values CHECK (position BETWEEN 1 AND 5)');

        Schema::create('files', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->string('storage_key', 160)->collation('utf8mb4_0900_bin');
            $table->string('original_name', 255);
            $table->string('media_type', 127)->nullable();
            $table->unsignedInteger('size_bytes');
            $table->binary('sha256', 32, fixed: true);
            $table->enum('state', ['staged', 'ready', 'purge_pending'])->default('staged');
            $table->dateTime('cleanup_after', 6)->nullable();
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('updated_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique('storage_key');
            $table->index(['state', 'cleanup_after', 'id']);
        });

        DB::statement('ALTER TABLE files ADD CONSTRAINT files_valid_values CHECK (size_bytes BETWEEN 1 AND 10485760)');

        Schema::create('submission_attachments', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('submission_id');
            $table->unsignedBigInteger('file_id');
            $table->unsignedTinyInteger('position');

            $table->unique(['submission_id', 'position']);
            $table->unique('file_id');

            $table->foreign('submission_id')
                ->references('id')->on('submissions')->cascadeOnDelete();
            $table->foreign('file_id')
                ->references('id')->on('files')->restrictOnDelete();
        });

        DB::statement('ALTER TABLE submission_attachments ADD CONSTRAINT submission_attachments_valid_values CHECK (position BETWEEN 1 AND 5)');

        Schema::create('reviews', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->unsignedBigInteger('submission_id')->primary();
            $table->unsignedBigInteger('reviewed_by_user_id');
            $table->enum('decision', ['approved', 'revision_required']);
            $table->string('feedback', 2000)->default('');
            $table->dateTime('reviewed_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->index(['reviewed_by_user_id', 'reviewed_at']);
            $table->index(['decision', 'reviewed_at', 'submission_id']);

            $table->foreign('submission_id')
                ->references('id')->on('submissions')->cascadeOnDelete();
            $table->foreign('reviewed_by_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        DB::statement("ALTER TABLE reviews ADD CONSTRAINT reviews_valid_values CHECK (decision <> 'revision_required' OR CHAR_LENGTH(TRIM(feedback)) > 0)");
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('submission_attachments');
        Schema::dropIfExists('files');
        Schema::dropIfExists('submission_links');
        Schema::dropIfExists('submissions');
    }
};
