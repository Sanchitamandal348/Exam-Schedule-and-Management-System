#pragma once
#ifndef NOTIFICATIONCENTER_H
#define NOTIFICATIONCENTER_H

#include <string>
#include <vector>
#include "utils.h"

struct Notification {
    std::string notifId;
    std::string type;
    std::string message;
    std::string timestamp;
    bool isRead = false;

    std::string serialize() const;
    static Notification deserialize(const std::string& line);
};

class NotificationCenter {
public:
    NotificationCenter();
    void menu(const std::vector<std::string>& breadcrumb);
    void addNotification(const std::string& type, const std::string& message);
    void viewNotifications();
    void markAllRead();
    void clearAll();

    std::vector<Notification> loadAll() const;
    bool saveAll(const std::vector<Notification>& list) const;
    int getUnreadCount() const;

private:
    void printNotifTable(const std::vector<Notification>& list) const;
    std::string nextId() const;
};

#endif // NOTIFICATIONCENTER_H