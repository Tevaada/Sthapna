<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('workspace_id');
            $table->string('name', 100);
            $table->string('description', 200)->default('');
            $table->enum('status', ['pending', 'in_progress', 'completed'])->default('pending');
            $table->date('start_date')->nullable();
            $table->date('due_date')->nullable();
            $table->unsignedBigInteger('version')->default(1);
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('updated_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['workspace_id', 'id']);
            $table->index(['workspace_id', 'status', 'id']);

            $table->foreign('workspace_id')
                ->references('id')->on('workspaces')->cascadeOnDelete();
        });

        DB::statement('ALTER TABLE projects ADD CONSTRAINT projects_valid_values CHECK (start_date IS NULL OR due_date IS NULL OR due_date >= start_date)');

        Schema::create('project_memberships', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('workspace_id');
            $table->unsignedBigInteger('project_id');
            $table->unsignedBigInteger('user_id');
            $table->dateTime('joined_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['project_id', 'user_id']);
            $table->index(['workspace_id', 'project_id']);
            $table->index(['workspace_id', 'user_id']);

            $table->foreign(['workspace_id', 'project_id'])
                ->references(['workspace_id', 'id'])->on('projects')->cascadeOnDelete();
            $table->foreign(['workspace_id', 'user_id'])
                ->references(['workspace_id', 'user_id'])->on('workspace_memberships')->restrictOnDelete();
        });

        Schema::create('tasks', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('project_id');
            $table->unsignedBigInteger('created_by_user_id');
            $table->string('title', 100);
            $table->string('description', 500)->default('');
            $table->enum('status', ['pending', 'in_progress', 'completed'])->default('pending');
            $table->enum('priority', ['low', 'medium', 'high'])->default('medium');
            $table->date('start_date')->nullable();
            $table->date('due_date')->nullable();
            $table->unsignedBigInteger('version')->default(1);
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('updated_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['project_id', 'id']);
            $table->index(['project_id', 'status', 'id']);
            $table->index(['project_id', 'due_date', 'id']);
            $table->index('created_by_user_id');

            $table->foreign('project_id')
                ->references('id')->on('projects')->cascadeOnDelete();
            $table->foreign('created_by_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });

        DB::statement('ALTER TABLE tasks ADD CONSTRAINT tasks_valid_values CHECK (start_date IS NULL OR due_date IS NULL OR due_date >= start_date)');

        Schema::create('task_assignments', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');

            $table->id();
            $table->unsignedBigInteger('project_id');
            $table->unsignedBigInteger('task_id');
            $table->unsignedBigInteger('user_id');
            $table->unsignedBigInteger('assigned_by_user_id');
            $table->dateTime('assigned_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));

            $table->unique(['task_id', 'user_id']);
            $table->index(['project_id', 'task_id']);
            $table->index(['project_id', 'user_id']);
            $table->index(['user_id', 'task_id']);
            $table->index('assigned_by_user_id');

            $table->foreign(['project_id', 'task_id'])
                ->references(['project_id', 'id'])->on('tasks')->cascadeOnDelete();
            $table->foreign(['project_id', 'user_id'])
                ->references(['project_id', 'user_id'])->on('project_memberships')->restrictOnDelete();
            $table->foreign('assigned_by_user_id')
                ->references('id')->on('users')->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_assignments');
        Schema::dropIfExists('tasks');
        Schema::dropIfExists('project_memberships');
        Schema::dropIfExists('projects');
    }
};
