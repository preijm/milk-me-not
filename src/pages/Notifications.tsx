import { useNotifications } from "@/hooks/useNotifications";
import { StoryAppLayout } from "@/components/story/StoryAppLayout";
import { NotificationList } from "@/components/notifications/NotificationList";

const Notifications = () => {
  const { notifications, unreadCount, markAllAsRead } = useNotifications();

  return (
    <StoryAppLayout title="Who replied, who agreed.">
      <div className="story-hairline overflow-hidden rounded-3xl bg-white">
        {notifications.length > 0 && unreadCount > 0 && (
          <div className="flex justify-end border-b border-story-ink/[0.07] px-5 py-0.5">
            <button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex min-h-11 items-center text-[0.8125rem] font-bold text-story-green-dark transition-opacity md:hover:opacity-70"
            >
              Mark all read
            </button>
          </div>
        )}
        <NotificationList variant="page" />
      </div>
    </StoryAppLayout>
  );
};

export default Notifications;
