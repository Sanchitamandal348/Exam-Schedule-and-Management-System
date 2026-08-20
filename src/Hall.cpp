#include "Hall.h"
#include "FileManager.h"
#include <iostream>
#include <algorithm>
#include <iomanip>

std::string Hall::serialize() const {
    return hallNumber + "|" + std::to_string(capacity) + "|" + std::to_string(floor) + "|" +
           (isAvailable ? "1" : "0") + "|" + facilities + "|" +
           Utils::join(bookedSlots, ";");
}

Hall Hall::deserialize(const std::string& line) {
    auto parts = Utils::split(line, '|');
    Hall h;
    if (parts.size() >= 6) {
        h.hallNumber   = parts[0];
        try { h.capacity = std::stoi(parts[1]); } catch(...) { h.capacity = 0; }
        try { h.floor    = std::stoi(parts[2]); } catch(...) { h.floor = 0; }
        h.isAvailable  = (parts[3] == "1");
        h.facilities   = parts[4];
        if (!parts[5].empty()) h.bookedSlots = Utils::split(parts[5], ';');
    }
    return h;
}

bool Hall::isBookedAt(const std::string& date, const std::string& time) const {
    std::string slot = date + " " + time;
    for (auto& s : bookedSlots) if (s == slot) return true;
    return false;
}

HallManager::HallManager() {}

std::vector<Hall> HallManager::loadAll() const {
    std::vector<Hall> list;
    for (auto& line : FileManager::loadLines(FILE_HALLS))
        list.push_back(Hall::deserialize(line));
    return list;
}

bool HallManager::saveAll(const std::vector<Hall>& list) const {
    std::vector<std::string> lines;
    for (auto& h : list) lines.push_back(h.serialize());
    return FileManager::saveLines(FILE_HALLS, lines);
}

Hall HallManager::findByNumber(const std::string& num) const {
    for (auto& h : loadAll()) if (h.hallNumber == num) return h;
    return Hall{};
}

int HallManager::getTotalCount() const { return (int)loadAll().size(); }

std::vector<Hall> HallManager::getAvailableHalls(int requiredCapacity, const std::string& date, const std::string& time) const {
    std::vector<Hall> result;
    for (auto& h : loadAll()) {
        if (h.isAvailable && h.capacity >= requiredCapacity && !h.isBookedAt(date, time))
            result.push_back(h);
    }
    std::sort(result.begin(), result.end(), [](const Hall& a, const Hall& b){
        return a.capacity < b.capacity;
    });
    return result;
}

bool HallManager::bookSlot(const std::string& hallNum, const std::string& date, const std::string& time) {
    auto list = loadAll();
    for (auto& h : list) {
        if (h.hallNumber == hallNum) {
            std::string slot = date + " " + time;
            h.bookedSlots.push_back(slot);
            return saveAll(list);
        }
    }
    return false;
}

bool HallManager::releaseSlot(const std::string& hallNum, const std::string& date, const std::string& time) {
    auto list = loadAll();
    for (auto& h : list) {
        if (h.hallNumber == hallNum) {
            std::string slot = date + " " + time;
            h.bookedSlots.erase(
                std::remove(h.bookedSlots.begin(), h.bookedSlots.end(), slot),
                h.bookedSlots.end());
            return saveAll(list);
        }
    }
    return false;
}

void HallManager::printHallTable(const std::vector<Hall>& list) const {
    if (list.empty()) { Utils::printWarning("No halls found."); return; }
    std::vector<Utils::Column> cols = {
        {"Hall No",8}, {"Capacity",9,true}, {"Floor",6,true},
        {"Available",10}, {"Facilities",20}, {"Bookings",9,true}
    };
    Utils::printTableHeader(cols);
    for (auto& h : list) {
        Utils::printTableRow({h.hallNumber, std::to_string(h.capacity), std::to_string(h.floor),
            h.isAvailable ? "Yes" : "No", h.facilities, std::to_string((int)h.bookedSlots.size())}, cols);
    }
    Utils::printTableFooter(cols);
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  Total: " << list.size() << " hall(s)\n";
    Utils::resetColor();
}

void HallManager::menu(const std::vector<std::string>& breadcrumb) {
    while (true) {
        Utils::clearScreen();
        auto bc = breadcrumb; bc.push_back("Hall Management");
        Utils::printBreadcrumb(bc);
        Utils::printHeader("  HALL MANAGEMENT MODULE", 62);
        Utils::setColor(CLR_WHITE);
        std::cout << "\n    [1]  Add Hall\n    [2]  Edit Hall\n    [3]  Delete Hall\n"
                     "    [4]  View All Halls\n    [0]  Back\n\n";
        int ch = Utils::getMenuChoice("  Enter choice: ", 0, 4);
        switch (ch) {
            case 1: addHall();    break;
            case 2: editHall();   break;
            case 3: deleteHall(); break;
            case 4: viewAllHalls(); break;
            case 0: return;
        }
    }
}

void HallManager::addHall() {
    Utils::clearScreen();
    Utils::printHeader("  ADD NEW HALL", 62);
    std::cout << "\n";
    auto list = loadAll();
    Hall h;
    while (true) {
        h.hallNumber = Utils::getString("  Hall Number     : ");
        bool found = false;
        for (auto& x : list) if (x.hallNumber == h.hallNumber) { found = true; break; }
        if (found) Utils::printError("Hall number already exists.");
        else break;
    }
    h.capacity    = Utils::getInt("  Capacity        : ", 1, 1000);
    h.floor       = Utils::getInt("  Floor           : ", 0, 50);
    h.facilities  = Utils::getString("  Facilities (e.g. AC,Projector): ", true);
    std::string avail = Utils::getString("  Is Available? [Y/N]: ");
    h.isAvailable = (!avail.empty() && (avail[0]=='Y'||avail[0]=='y'));

    if (Utils::getConfirmation("  Save hall?")) {
        list.push_back(h);
        if (saveAll(list)) Utils::printSuccess("Hall " + h.hallNumber + " added.");
        else Utils::printError("Failed.");
    } else Utils::printWarning("Cancelled.");
    Utils::pauseForEnter();
}

void HallManager::editHall() {
    Utils::clearScreen();
    Utils::printHeader("  EDIT HALL", 62);
    std::cout << "\n";
    std::string num = Utils::getString("  Enter Hall Number: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].hallNumber == num) { idx = i; break; }
    if (idx == -1) { Utils::printError("Hall not found."); Utils::pauseForEnter(); return; }
    Hall& h = list[idx];
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Editing Hall: " << h.hallNumber << "\n";
    Utils::setColor(CLR_DARK_GRAY);
    std::cout << "  (Press ENTER to keep current)\n\n";
    Utils::resetColor();
    auto editStr = [](const std::string& prompt, const std::string& current) {
        Utils::setColor(CLR_GRAY);
        std::cout << "  " << prompt << " [" << current << "]: ";
        Utils::setColor(CLR_WHITE);
        std::string v; std::getline(std::cin, v); v = Utils::trim(v);
        return v.empty() ? current : v;
    };
    h.facilities  = editStr("Facilities   ", h.facilities);
    std::string cap = editStr("Capacity     ", std::to_string(h.capacity));
    try { h.capacity = std::stoi(cap); } catch(...) {}
    std::string fl = editStr("Floor        ", std::to_string(h.floor));
    try { h.floor = std::stoi(fl); } catch(...) {}
    std::string avl = editStr("Available[Y/N]", h.isAvailable ? "Y" : "N");
    h.isAvailable = (!avl.empty() && (avl[0]=='Y'||avl[0]=='y'));

    if (Utils::getConfirmation("  Save?")) {
        if (saveAll(list)) Utils::printSuccess("Hall updated.");
        else Utils::printError("Failed.");
    }
    Utils::pauseForEnter();
}

void HallManager::deleteHall() {
    Utils::clearScreen();
    Utils::printHeader("  DELETE HALL", 62);
    std::cout << "\n";
    std::string num = Utils::getString("  Enter Hall Number: ");
    auto list = loadAll();
    int idx = -1;
    for (int i = 0; i < (int)list.size(); i++) if (list[i].hallNumber == num) { idx = i; break; }
    if (idx == -1) { Utils::printError("Hall not found."); Utils::pauseForEnter(); return; }
    Utils::setColor(CLR_YELLOW);
    std::cout << "\n  Hall: " << list[idx].hallNumber << " | Capacity: " << list[idx].capacity << "\n";
    Utils::resetColor();
    if (Utils::getConfirmation("  Delete?")) {
        list.erase(list.begin() + idx);
        if (saveAll(list)) Utils::printSuccess("Hall deleted.");
        else Utils::printError("Failed.");
    }
    Utils::pauseForEnter();
}

void HallManager::viewAllHalls() {
    Utils::clearScreen();
    Utils::printHeader("  ALL EXAMINATION HALLS", 62);
    std::cout << "\n";
    auto list = loadAll();
    std::sort(list.begin(), list.end(), [](auto& a, auto& b){ return a.hallNumber < b.hallNumber; });
    printHallTable(list);
    Utils::pauseForEnter();
}