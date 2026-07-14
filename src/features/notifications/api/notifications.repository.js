import { supabase } from "../../../lib/supabase";

export class NotificationRepository {
  static async getNotifications(userId, unreadOnly = false) {
    let query = supabase
      .from("notifications")
      .select("id, title, message, notification_type, is_read, link, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (unreadOnly) {
      query = query.eq("is_read", false);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  static async getUnreadCount(userId) {
    const { count, error } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) throw error;
    return count || 0;
  }

  static async markAsRead(notificationId) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId);
    if (error) throw error;
  }

  static async markAllAsRead(userId) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    if (error) throw error;
  }

  static async createNotification({ userId, title, message, type, link }) {
    const { data, error } = await supabase.from("notifications").insert({
      user_id: userId,
      title,
      message,
      notification_type: type || "info",
      link,
    });
    if (error) throw error;
    return data;
  }
}
