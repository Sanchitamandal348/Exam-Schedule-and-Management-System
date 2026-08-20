#include "NotificationCenter.h"
#include "FileManager.h"
#include <iostream>
#include <iomanip>

std::string Notification::serialize() const {
    return notifId + "|" + type + "|" + message + "|" + timestamp + "|" + (isRead ? "1" : "0");
}

Notification Notification::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Notification n;
    if (parts.size() >= 5) {
        n.notifId    = parts[0]; n.type      = parts[1];
        n.message    = parts[2]; n.timestamp = parts[3];
        n.isRead     = (parts[4] == "1");
    }
    return n;
}

NotificationCenter::NotificationCenter() {}

std::vector<Notification> NotificationCenter::loadAll() const {
    std::vector<Notification> list;
    for (auto& line : FileManager::loadLines(FILE_NOTIFICATIONS))
        list.push_back(Notification::deserialize(line));
    return list;
}

bool NotificationCenter::saveAll(const std::vector<Notification>& list) const {
    std::vector<std::string> lines;
    for (auto& n : list) lines.push_back(n.serialize());
    return FileManager::saveLines(FILE_NOTIFICATIONS, lines);
}

std::string NotificationCenter::nextId() const {
    auto all = loadAll();
    int max = 0;
    for (auto& n : all) {
        try { int x = std::stoi(n.notifId.substr(1)); if (x > max) max = x; } catch(...) {}
    }
    return Utils::generateId("N", max + 1);
}

int NotificationCenter::getUnreadCount() const {
    int cnt = 0;
    for (auto& n : loadAll()) if (!n.isRead) cnt++;
    return cnt;
}

void NotificationCenter::addNotification(const std::string& type, const std::string& message) {
    auto list = loadAll();
    Notification n;
    n.notifId    = nextId();
    n.type       = type;
    n.message    = message;
    n.timestamp  = Utils::getCurrentDateTime();
    n.isRead     = false;
    list.push_back(n);
    saveAll(list);
}

void NotificationCenter::printNotifTable(const std::vector<Notification>& list) const {
    if (list.empty()) { Utils::printWarning("No notifications."); return; }
    std::vector<Utils::Column> cols = {
        {"ID",6}, {"Type",16}, {"Message",36}, {"Time",20}
    };
    Utils::printTableHeader(cols);
    for (auto& n : list) {
        if (!n.isRead) Utils::setColor(CLR_YELLOW);
        else           Utils::setColor(CLR_DARK_GRAY);
        Utils::printTableRow({n.notifId, n.type, n.message, n.timestamp}, cols);
        Utils::resetColor();
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_YELLOW);
    std::cout << "  Unread: " << getUnreadCount() << " | ";
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "Total: " << list.size() << "\n";
    Utils::resetColor();
}

void NotificationCenter::viewNotifications() {
    Utils::clearScreen();
    Utils::printHeader("  NOTIFICATION CENTER", 62);
    auto all = loadAll();
    std::stable_sort(all.begin(), all.end(), [](const Notification& a, const Notification& b){
        return !a.isRead && b.isRead;
    });
    std::cout << "\n";
    printNotifTable(all);

    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "\n  [Yellow = Unread | Gray = Read]\n";
    Utils::resetColor();
}

void NotificationCenter::markAllRead() {
    auto list = loadAll();
    for (auto& n : list) n.isRead = true;
    if (saveAll(list)) Utils::printSuccess("All notifications marked as read.");
    else Utils::printError("Failed.");
}

void NotificationCenter::clearAll() {
    if (Utils::getConfirmation("  Clear ALL notifications?")) {
        if (saveAll({})) Utils::printSuccess("Notifications cleared.");
        else Utils::printError("Failed.");
    }
}

void NotificationCenter::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Notifications");
        Utils::printBreadcrumb(bc);

        int unread = getUnreadCount();
        std::string title = "  NOTIFICATION CENTER";
        if (unread > 0) title += " (" + std::to_string(unread) + " unread)";
        Utils::printHeader(title, 62);

        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  View Notifications\n"
                     "    [2]  Mark All as Read\n"
                     "    [3]  Clear All\n"
                     "    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 3);
        switch (ch) {
            case 1: viewNotifications();        Utils::pauseForEnter(); break;
            case 2: markAllRead();              Utils::pauseForEnter(); break;
            case 3: clearAll();                 Utils::pauseForEnter(); break;
            case 0: return;
        }
    }
}