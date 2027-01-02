<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('workspaces', function (Blueprint $table): void {
            $table->enum('visibility', ['private', 'public'])->default('private');
            $table->index(['visibility', 'id']);
        });
        Schema::table('workspace_memberships', function (Blueprint $table): void {
            $table->enum('designation', ['member', 'administrator'])->default('member');
        });
        Schema::table('workspace_invitations', function (Blueprint $table): void {
            $table->binary('link_lookup', 32, fixed: true)->nullable()->unique();
            $table->text('encrypted_link')->nullable();
        });
        Schema::create('workspace_join_requests', function (Blueprint $table): void {
            $table->engine('InnoDB');
            $table->charset('utf8mb4');
            $table->collation('utf8mb4_0900_ai_ci');
            $table->id();
            $table->foreignId('workspace_id')->constrained()->cascadeOnDelete();
            $table->foreignId('applicant_user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('decided_by_user_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->enum('method', ['code', 'link']);
            $table->enum('status', ['pending', 'approved', 'rejected', 'cancelled'])->default('pending');
            $table->unsignedTinyInteger('pending_marker')->nullable()->storedAs("CASE WHEN status = 'pending' THEN 1 ELSE NULL END");
            $table->dateTime('created_at', 6)->default(DB::raw('CURRENT_TIMESTAMP(6)'));
            $table->dateTime('decided_at', 6)->nullable();
            $table->unique(['workspace_id', 'applicant_user_id', 'pending_marker'], 'workspace_join_requests_one_pending');
            $table->index(['workspace_id', 'status', 'id']);
            $table->index(['applicant_user_id', 'id']);
        });
        DB::statement("ALTER TABLE workspace_join_requests ADD CONSTRAINT workspace_join_requests_decision CHECK ((status = 'pending' AND decided_by_user_id IS NULL AND decided_at IS NULL) OR (status <> 'pending' AND decided_by_user_id IS NOT NULL AND decided_at IS NOT NULL))");
    }

    public function down(): void
    {
        Schema::dropIfExists('workspace_join_requests');
        Schema::table('workspace_invitations', function (Blueprint $table): void {
            $table->dropUnique(['link_lookup']);
            $table->dropColumn(['link_lookup', 'encrypted_link']);
        });
        Schema::table('workspace_memberships', fn (Blueprint $table) => $table->dropColumn('designation'));
        Schema::table('workspaces', function (Blueprint $table): void {
            $table->dropIndex(['visibility', 'id']);
            $table->dropColumn('visibility');
        });
    }
};
