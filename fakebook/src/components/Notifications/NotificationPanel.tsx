import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  selectNotifications,
  selectNotificationsLoading,
  markAsRead,
  markAllAsRead,
  type Notification as AppNotification,
} from "../../features/notifications/notificationSlice";
import type { AppDispatch } from "../../store";
import { Panel } from "primereact/panel";
import { Avatar } from "primereact/avatar";
import { Button } from "primereact/button";
import { Divider } from "primereact/divider";
import { resolveAssetUrl } from "../../lib/api";
import "./NotificationPanel.css";

interface NotificationPanelProps {
  onClose: () => void;
}

function NotificationPanel({ onClose }: NotificationPanelProps) {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const notifications = useSelector(selectNotifications);
  const loading = useSelector(selectNotificationsLoading);

  const getNotificationMessage = (notification: AppNotification) => {
    switch (notification.type) {
      case "LIKE":
        return `${notification.sender} kedvelte a posztodat`;
      case "COMMENT":
        return `${notification.sender} hozzászólt a posztodhoz`;
      case "SHARE":
        return `${notification.sender} megosztotta a posztodat`;
      case "FRIEND_REQUEST":
        return `${notification.sender} ismerősnek jelölt`;
      case "FRIEND_REQUEST_ACCEPTED":
        return `${notification.sender} elfogadta a barátkérésed`;
      default:
        return "Új értesítés";
    }
  };

  const handleNotificationClick = (notification: AppNotification) => {
    dispatch(markAsRead(notification.id));

    const scrollToPost = notification.referenceId;

    if (notification.referenceType === "POST") {
      const state = { scrollToPost };
      if (notification.groupId) {
        navigate(`/groups/${notification.groupId}`, { state });
      } else {
        navigate("/feed", { state });
      }
    } else if (notification.referenceType === "PROFILE") {
      navigate(`/profile/${notification.sender}`);
    }

    onClose();
  };

  const handleMarkAllAsRead = () => {
    dispatch(markAllAsRead());
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Panel
      header={
        <div className="flex justify-content-between align-items-center w-full">
          <span>Értesítések</span>
          {unreadCount > 0 && (
            <Button
              label="Összes megjelölése olvasottnak"
              icon="pi pi-check-circle"
              className="p-button-text p-button-sm"
              onClick={handleMarkAllAsRead}
            />
          )}
        </div>
      }
      className="notification-panel shadow-2"
      style={{ width: "400px", maxHeight: "600px", overflowY: "auto" }}
    >
      {loading ? (
        <p className="text-center text-500">Betöltés...</p>
      ) : notifications.length === 0 ? (
        <p className="text-center text-500">Nincsenek értesítések</p>
      ) : (
        <div className="flex flex-column gap-2">
          {notifications.map((notification, index) => (
            <div key={notification.id}>
              <div
                role="button"
                tabIndex={0}
                className={`notification-item flex gap-2 p-2 border-round cursor-pointer ${
                  !notification.read ? "notification-unread" : ""
                }`}
                onClick={() => handleNotificationClick(notification)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNotificationClick(notification);
                  }
                }}
                style={{
                  backgroundColor: notification.read ? "transparent" : "#f0f7ff",
                }}
              >
                <Avatar
                  image={resolveAssetUrl(notification.senderProfilePicture, true)}
                  label={!notification.senderProfilePicture ? notification.sender?.[0]?.toUpperCase() : undefined}
                  size="normal"
                  shape="circle"
                  style={{
                    backgroundColor: notification.senderProfilePicture ? "transparent" : "#1877f2",
                  }}
                />
                <div className="flex-1">
                  <div className="flex justify-content-between">
                    <strong>{getNotificationMessage(notification)}</strong>
                    {!notification.read && (
                      <span
                        style={{
                          display: "inline-block",
                          width: "8px",
                          height: "8px",
                          backgroundColor: "#1877f2",
                          borderRadius: "50%",
                        }}
                      />
                    )}
                  </div>
                  <small className="text-500">
                    {new Date(notification.createdAt).toLocaleDateString("hu-HU", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </small>
                </div>
              </div>
              {index < notifications.length - 1 && <Divider />}
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

export default NotificationPanel;
