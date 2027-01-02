<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('channels', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('workspace_id');
            $table->enum('channel_key', ['announcements', 'general', 'questions-and-help']);

            $table->unique(['workspace_id', 'channel_key']);

            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
        });

        Schema::create('channel_posts', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('channel_id');
            $table->unsignedBigInteger('author_user_id');
            $table->unsignedBigInteger('reply_to_post_id')->nullable();
            $table->string('title', 100)->nullable();
            $table->string('body', 2000);
            $table->boolean('pinned')->default(false);
            $table->unsignedBigInteger('version')->default(1);
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('edited_at', 6)->nullable();
            $table->dateTime('deleted_at', 6)->nullable();

            $table->unique(['channel_id', 'id']);
            $table->index(['channel_id', 'reply_to_post_id']);
            $table->index(['channel_id', 'created_at', 'id']);
            $table->index('author_user_id');

            $table->foreign('channel_id')
                ->references('id')->on('channels')->cascadeOnDelete();
            $table->foreign('author_user_id')
                ->references('id')->on('users')->restrictOnDelete();
            $table->foreign(['channel_id', 'reply_to_post_id'])
                ->references(['channel_id', 'id'])->on('channel_posts')->restrictOnDelete();
        });

        Schema::create('resources', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('workspace_id');
            $table->unsignedBigInteger('author_user_id');
            $table->enum('category', ['brief', 'guidelines', 'reference']);
            $table->enum('kind', ['file', 'link']);
            $table->string('title', 100);
            $table->unsignedBigInteger('file_id')->nullable();
            $table->string('url', 2048)->nullable();
            $table->unsignedBigInteger('version')->default(1);
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('updated_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique('file_id');
            $table->index(['workspace_id', 'category', 'created_at', 'id']);
            $table->index('author_user_id');

            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
            $table->foreign('author_user_id')
                ->references('id')->on('users')->restrictOnDelete();
            $table->foreign('file_id')
                ->references('id')->on('files')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resources');
        Schema::dropIfExists('channel_posts');
        Schema::dropIfExists('channels');
    }
};
