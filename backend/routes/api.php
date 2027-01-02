<?php

use App\Http\Controllers\AcademicController;
use App\Http\Controllers\Auth\SessionController;
use App\Http\Controllers\ChannelController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\TaskController;
use App\Http\Controllers\WorkspaceAccessController;
use App\Http\Controllers\WorkspaceController;
use App\Http\Middleware\RequireActiveSession;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']))
    ->name('api.v1.health');

Route::get('/me', [SessionController::class, 'show'])
    ->middleware(RequireActiveSession::class);

Route::middleware(RequireActiveSession::class)->controller(ChannelController::class)
    ->prefix('/workspaces/{workspace}/channels')
    ->where(['workspace' => '[1-9][0-9]{0,19}', 'channel' => 'announcements|general|questions-and-help', 'post' => '[1-9][0-9]{0,19}'])
    ->group(function (): void {
        Route::get('/', 'index')->name('channels.index');
        Route::get('/{channel}', 'show')->name('channels.show');
        Route::get('/{channel}/posts', 'posts')->name('channels.posts.index');
        Route::post('/{channel}/posts', 'store')->name('channels.posts.store');
        Route::get('/{channel}/posts/{post}', 'post')->name('channels.posts.show');
        Route::patch('/{channel}/posts/{post}', 'update')->name('channels.posts.update');
        Route::delete('/{channel}/posts/{post}', 'destroy')->name('channels.posts.destroy');
    });

Route::middleware(RequireActiveSession::class)->controller(AcademicController::class)
    ->prefix('/workspaces/{workspace}')
    ->where(array_fill_keys(['workspace', 'task', 'submission', 'attachment'], '[1-9][0-9]{0,19}'))
    ->group(function (): void {
        Route::get('/assignments', 'assignments')->name('academic.assignments');
        Route::get('/assignments/{task}', 'assignment')->name('academic.assignment');
        Route::get('/reviews', 'queue')->name('academic.queue');
        Route::get('/tasks/{task}/submissions', 'history')->name('academic.history');
        Route::post('/tasks/{task}/submissions', 'submit')->name('academic.submit');
        Route::get('/tasks/{task}/submissions/{submission}', 'show')->name('academic.show');
        Route::post('/tasks/{task}/submissions/{submission}/review', 'review')->name('academic.review');
        Route::get('/tasks/{task}/submissions/{submission}/attachments/{attachment}/download', 'download')->name('academic.download');
    });

Route::middleware(RequireActiveSession::class)->controller(TaskController::class)
    ->prefix('/workspaces/{workspace}')
    ->where(array_fill_keys(['workspace', 'task', 'project', 'user'], '[1-9][0-9]{0,19}'))
    ->group(function (): void {
        Route::get('/tasks', 'index')->name('tasks.index');
        Route::post('/tasks', 'store')->name('tasks.store');
        Route::get('/tasks/{task}', 'show')->name('tasks.show');
        Route::patch('/tasks/{task}', 'update')->name('tasks.update');
        Route::delete('/tasks/{task}', 'destroy')->name('tasks.destroy');
        Route::patch('/tasks/{task}/status', 'status')->name('tasks.status');
        Route::get('/tasks/{task}/assignees', 'assignees')->name('tasks.assignees');
        Route::put('/tasks/{task}/assignees', 'replace')->name('tasks.assignees.replace');
        Route::put('/tasks/{task}/assignees/{user}', 'add')->name('tasks.assignees.add');
        Route::delete('/tasks/{task}/assignees/{user}', 'remove')->name('tasks.assignees.remove');
        Route::get('/tasks/{task}/activities', 'activities')->name('tasks.activities');
        Route::get('/projects/{project}/eligible-task-assignees', 'eligible')->name('tasks.eligible');
    });

Route::middleware(RequireActiveSession::class)->controller(ProjectController::class)
    ->prefix('/workspaces/{workspace}/projects')
    ->where(array_fill_keys(['workspace', 'project', 'user'], '[1-9][0-9]{0,19}'))
    ->group(function (): void {
        Route::get('/', 'index')->name('projects.index');
        Route::post('/', 'store')->name('projects.store');
        Route::get('/{project}', 'show')->name('projects.show');
        Route::patch('/{project}', 'update')->name('projects.update');
        Route::delete('/{project}', 'destroy')->name('projects.destroy');
        Route::get('/{project}/memberships', 'members')->name('projects.members.index');
        Route::get('/{project}/eligible-members', 'eligible')->name('projects.members.eligible');
        Route::put('/{project}/memberships/{user}', 'add')->name('projects.members.add');
        Route::delete('/{project}/memberships/{user}', 'remove')->name('projects.members.remove');
    });

Route::middleware(RequireActiveSession::class)->controller(WorkspaceController::class)->group(function (): void {
    Route::get('/workspaces', 'index')->name('workspaces.index');
    Route::post('/workspaces', 'store')->name('workspaces.store');

    Route::prefix('/workspaces/{workspace}')->where(['workspace' => '[1-9][0-9]{0,19}'])->group(function (): void {
        Route::get('/', 'show')->name('workspaces.show');
        Route::patch('/', 'update')->name('workspaces.update');
        Route::delete('/', 'destroy')->name('workspaces.destroy');
        Route::post('/invitation', 'rotate')->name('workspaces.rotate');
        Route::delete('/invitation', 'revoke')->name('workspaces.revoke');
        Route::get('/memberships', 'members')->name('workspaces.members');
        Route::delete('/memberships/me', 'leave')->name('workspaces.leave');
        Route::delete('/memberships/{membership}', 'removeMember')->where('membership', '[1-9][0-9]{0,19}')->name('workspaces.remove-member');
    });
});

Route::middleware(RequireActiveSession::class)->controller(WorkspaceAccessController::class)->group(function (): void {
    Route::get('/workspace-discovery', 'discover')->name('workspaces.discover');
    Route::post('/workspace-invitation-preview', 'preview')->middleware('throttle:workspace-invitation')->name('workspaces.preview');
    Route::post('/workspace-joins', 'join')->middleware('throttle:workspace-invitation')->name('workspaces.join');
    Route::get('/workspace-join-requests', 'mine')->name('workspaces.requests.mine');
    Route::delete('/workspace-join-requests/{joinRequest}', 'cancel')->whereNumber('joinRequest')->name('workspaces.requests.cancel');

    Route::prefix('/workspaces/{workspace}')->where(['workspace' => '[1-9][0-9]{0,19}'])->group(function (): void {
        Route::post('/join', 'joinPublic')->middleware('throttle:workspace-invitation')->name('workspaces.join-public');
        Route::get('/join-requests', 'requests')->name('workspaces.requests.index');
        Route::patch('/join-requests/{joinRequest}', 'decision')->whereNumber('joinRequest')->name('workspaces.requests.decide');
        Route::post('/member-lookup', 'lookup')->middleware('throttle:workspace-account-lookup')->name('workspaces.member-lookup');
        Route::post('/memberships', 'add')->name('workspaces.members.add');
        Route::patch('/memberships/{membership}', 'designate')->whereNumber('membership')->name('workspaces.members.designate');
    });
});
