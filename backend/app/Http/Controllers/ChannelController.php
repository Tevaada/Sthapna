<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChannelPostRequest;
use App\Http\Requests\VersionPrecondition;
use App\Models\Channel;
use App\Models\ChannelPost;
use App\Models\User;
use App\Models\Workspace;
use App\Services\WorkspaceMutation;
use App\Services\WorkspaceService;
use Illuminate\Http\Request;
use Illuminate\Pagination\Cursor;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ChannelController
{
    public function __construct(
        private WorkspaceService $workspaces,
        private WorkspaceMutation $mutations,
    ) {}

    public function index(Request $request, string $workspace): array
    {
        $scope = $this->scope($request, $workspace);
        $channels = $scope->channels()->get()->keyBy('channel_key');

        return ['data' => collect(Channel::DEFAULTS)->keys()->map(
            fn (string $key) => $this->channelData($scope, $channels[$key], $request->user('web'))
        )->all()];
    }

    public function show(Request $request, string $workspace, string $channel): array
    {
        $scope = $this->scope($request, $workspace);

        return ['data' => $this->channelData($scope, $this->channel($scope, $channel), $request->user('web'))];
    }

    public function posts(ChannelPostRequest $request, string $workspace, string $channel): array
    {
        $record = $this->channel($this->scope($request, $workspace), $channel);
        $query = $record->posts()->with(['author:id,name', 'parent:id,deleted_at']);
        $search = $request->validated('q');
        if ($search !== null) {
            $query->whereNull('deleted_at')->where(fn ($rows) => $rows
                ->whereRaw('LOCATE(?, body) > 0', [$search])
                ->orWhereRaw('LOCATE(?, title) > 0', [$search]));
        }
        if ($channel === 'announcements') {
            $query->orderByDesc('pinned');
        }
        $page = $query->select(['channel_posts.*', 'created_at as cursor_created_at'])->orderByDesc('cursor_created_at')->orderByDesc('id')->cursorPaginate(30, cursor: $this->cursor($request, $channel));

        return [
            'data' => $page->getCollection()->map($this->postData(...))->all(),
            'nextCursor' => $page->nextCursor()?->encode(),
        ];
    }

    public function post(Request $request, string $workspace, string $channel, string $post): array
    {
        $record = $this->channel($this->scope($request, $workspace), $channel)
            ->posts()->with(['author:id,name', 'parent:id,deleted_at'])->findOrFail($post);

        return ['data' => $this->postData($record)];
    }

    public function store(ChannelPostRequest $request, string $workspace, string $channel)
    {
        $input = $this->content($request);
        $id = $this->write($request, $workspace, $channel, $input, function (Channel $record, User $actor) use ($input): string {
            $parent = $input['reply_to_post_id'] ?? null;
            if ($parent !== null) {
                $record->posts()->whereNull('deleted_at')->findOrFail($parent);
            }
            $post = $record->posts()->forceCreate([...$input, 'author_user_id' => $actor->id]);

            return (string) $post->id;
        }, 201);

        return response()->json($this->post($request, $workspace, $channel, $id), 201);
    }

    public function update(ChannelPostRequest $request, string $workspace, string $channel, string $post): array
    {
        $input = $this->content($request);
        abort_if($input === [], 422, 'Provide a post field to update.');
        $version = VersionPrecondition::read($request);
        $this->write($request, $workspace, $channel, [...$input, 'version' => $version],
            function (Channel $record, User $actor) use ($post, $version, $input): string {
                $current = $this->editable($record, $actor, $post, $version);
                $current->fill($input);
                if ($current->isDirty()) {
                    if ($current->isDirty(['title', 'body'])) {
                        $current->edited_at = now();
                    }
                    $current->version++;
                    $current->save();
                }

                return (string) $current->id;
            }, 200);

        return $this->post($request, $workspace, $channel, $post);
    }

    public function destroy(Request $request, string $workspace, string $channel, string $post)
    {
        $version = VersionPrecondition::read($request);
        $this->write($request, $workspace, $channel, ['version' => $version],
            function (Channel $record, User $actor) use ($post, $version): ?string {
                $current = $this->editable($record, $actor, $post, $version);
                if ($record->channel_key === 'announcements') {
                    $current->delete();
                } else {
                    $current->forceFill([
                        'body' => '', 'reply_to_post_id' => null, 'deleted_at' => now(),
                        'version' => $current->version + 1,
                    ])->save();
                }

                return null;
            }, 204);

        return response()->noContent();
    }

    private function cursor(ChannelPostRequest $request, string $channel): ?Cursor
    {
        $token = $request->validated('cursor');
        if ($token === null) {
            return null;
        }
        $cursor = Cursor::fromEncoded($token);
        $values = $cursor?->toArray() ?? [];
        abort_unless(($values['_pointsToNextItems'] ?? null) === true
            && (is_int($values['id'] ?? null) || is_string($values['id'] ?? null))
            && preg_match('/\A[1-9][0-9]{0,19}\z/', (string) $values['id'])
            && is_string($values['cursor_created_at'] ?? null)
            && preg_match('/\A[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{6})?\z/', $values['cursor_created_at'])
            && ($channel !== 'announcements' || is_bool($values['pinned'] ?? null)), 422, 'Invalid post cursor.');

        return $cursor;
    }

    private function scope(Request $request, string $workspace): Workspace
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        if ($scope->channels()->count() < count(Channel::DEFAULTS)) {
            return DB::transaction(function () use ($actor, $workspace): Workspace {
                $scope = $this->workspaces->locked($actor, $workspace);
                Channel::initialize($scope);

                return $scope;
            }, 3);
        }

        return $scope;
    }

    private function channel(Workspace $scope, string $key): Channel
    {
        return $scope->channels()->where('channel_key', $key)->firstOrFail();
    }

    private function write(Request $request, string $workspace, string $channel, array $input, callable $operation, int $status): ?string
    {
        $actor = $request->user('web');
        $scope = $this->workspaces->resolve($actor, $workspace);
        if ($channel === 'announcements') {
            Gate::forUser($actor)->authorize('manage', $scope);
        }

        $id = $this->mutations->run($request, $input,
            function (User $actor) use ($workspace, $channel, $operation): ?string {
                $scope = $this->workspaces->locked($actor, $workspace);
                if ($channel === 'announcements') {
                    Gate::forUser($actor)->authorize('manage', $scope);
                }
                Channel::initialize($scope);

                return $operation($this->channel($scope, $channel), $actor);
            }, $status);
        $scope = $this->workspaces->resolve($request->user('web'), $workspace);
        if ($channel === 'announcements') {
            Gate::forUser($request->user('web'))->authorize('manage', $scope);
        }

        return $id;
    }

    private function editable(Channel $channel, User $actor, string $id, int $version): ChannelPost
    {
        $post = $channel->posts()->whereNull('deleted_at')->lockForUpdate()->findOrFail($id);
        abort_unless($channel->channel_key === 'announcements' || (string) $post->author_user_id === (string) $actor->id, 403);
        VersionPrecondition::check((int) $post->version, $version);

        return $post;
    }

    private function content(ChannelPostRequest $request): array
    {
        $input = $request->validated();
        if (array_key_exists('replyTo', $input)) {
            $input['reply_to_post_id'] = $input['replyTo'];
            unset($input['replyTo']);
        }

        return $input;
    }

    private function channelData(Workspace $scope, Channel $channel, User $actor): array
    {
        return [
            'id' => $channel->channel_key, 'name' => Channel::DEFAULTS[$channel->channel_key],
            'workspaceId' => (string) $scope->id,
            'canPublish' => $channel->channel_key !== 'announcements' || $actor->can('manage', $scope),
        ];
    }

    private function postData(ChannelPost $post): array
    {
        return [
            'id' => (string) $post->id, 'authorId' => (string) $post->author_user_id,
            'author' => ['name' => $post->author->name],
            'title' => $post->title ?? '', 'body' => $post->deleted_at ? '' : $post->body,
            'pinned' => $post->pinned, 'replyTo' => $post->reply_to_post_id === null ? null : (string) $post->reply_to_post_id,
            'replyToDeleted' => $post->parent?->deleted_at !== null,
            'createdAt' => $post->created_at->toISOString(), 'editedAt' => $post->edited_at?->toISOString(),
            'deletedAt' => $post->deleted_at?->toISOString(), 'version' => (int) $post->version,
        ];
    }
}
