import ChannelRoom from "@/features/channels/ChannelRoom";
import { isChannel } from "@/features/channels/channelModel";

export default async function ChannelsPage({ params, searchParams }) {
  const { workspaceId } = await params;
  const { channel, post } = await searchParams;
  return <ChannelRoom workspaceId={workspaceId} channel={isChannel(channel) ? channel : "announcements"}
    post={typeof post === "string" && post.length <= 128 ? post : null} />;
}
