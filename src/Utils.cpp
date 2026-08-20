#include "utils.h"
#include <conio.h>
#include <cctype>

namespace Utils {

static HANDLE hConsole = GetStdHandle(STD_OUTPUT_HANDLE);

void setColor(int fg, int bg) {
    SetConsoleTextAttribute(hConsole, (WORD)((bg << 4) | fg));
}
void resetColor() { setColor(CLR_WHITE, CLR_BLACK); }

void clearScreen() {
    COORD coord = {0, 0};
    DWORD written;
    CONSOLE_SCREEN_BUFFER_INFO csbi;
    GetConsoleScreenBufferInfo(hConsole, &csbi);
    DWORD cells = csbi.dwSize.X * csbi.dwSize.Y;
    FillConsoleOutputCharacter(hConsole, ' ', cells, coord, &written);
    FillConsoleOutputAttribute(hConsole, csbi.wAttributes, cells, coord, &written);
    SetConsoleCursorPosition(hConsole, coord);
}

void setCursorPosition(int x, int y) {
    COORD c = {(SHORT)x, (SHORT)y};
    SetConsoleCursorPosition(hConsole, c);
}

void hideCursor() {
    CONSOLE_CURSOR_INFO ci; GetConsoleCursorInfo(hConsole, &ci);
    ci.bVisible = FALSE; SetConsoleCursorInfo(hConsole, &ci);
}
void showCursor() {
    CONSOLE_CURSOR_INFO ci; GetConsoleCursorInfo(hConsole, &ci);
    ci.bVisible = TRUE; SetConsoleCursorInfo(hConsole, &ci);
}

void pause(int ms) { Sleep(ms); }

void pauseForEnter(const std::string& msg) {
    setColor(COLOR_DIM);
    std::cout << "\n  " << msg;
    resetColor();
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
    std::cin.get();
}

void printSeparator(char ch, int width) {
    setColor(COLOR_BORDER);
    std::cout << "  " << std::string(width, ch) << "\n";
    resetColor();
}
void printThinSep(int width) { printSeparator('-', width); }

void printHeader(const std::string& title, int width) {
    setColor(COLOR_BORDER);
    std::cout << "\n  \xC9" << std::string(width, '\xCD') << "\xBB\n";
    setColor(COLOR_TITLE);
    int pad = (width - (int)title.size()) / 2;
    std::cout << "  \xBA" << std::string(pad, ' ') << title
              << std::string(width - pad - (int)title.size(), ' ') << "\xBA\n";
    setColor(COLOR_BORDER);
    std::cout << "  \xC8" << std::string(width, '\xCD') << "\xBC\n";
    resetColor();
}

void printBoxLine(const std::string& text, int width, int textColor) {
    setColor(COLOR_BORDER);
    std::cout << "  \xBA ";
    setColor(textColor);
    std::cout << std::left << std::setw(width - 2) << text;
    setColor(COLOR_BORDER);
    std::cout << "\xBA\n";
    resetColor();
}

void printCentered(const std::string& text, int width, int color) {
    int pad = (width - (int)text.size()) / 2;
    setColor(color);
    std::cout << std::string(pad + 2, ' ') << text << "\n";
    resetColor();
}

void printSuccess(const std::string& msg) {
    setColor(COLOR_SUCCESS);
    std::cout << "\n  [OK] " << msg << "\n";
    resetColor();
}
void printError(const std::string& msg) {
    setColor(COLOR_ERROR);
    std::cout << "\n  [ERROR] " << msg << "\n";
    resetColor();
}
void printWarning(const std::string& msg) {
    setColor(COLOR_WARNING);
    std::cout << "\n  [WARNING] " << msg << "\n";
    resetColor();
}
void printInfo(const std::string& msg) {
    setColor(COLOR_BORDER);
    std::cout << "\n  [INFO] " << msg << "\n";
    resetColor();
}

void printBreadcrumb(const std::vector<std::string>& path) {
    setColor(CLR_DARK_GRAY);
    std::cout << "\n  ";
    for (size_t i = 0; i < path.size(); i++) {
        if (i > 0) { setColor(CLR_DARK_CYAN); std::cout << " > "; }
        setColor(i == path.size()-1 ? CLR_WHITE : CLR_GRAY);
        std::cout << path[i];
    }
    std::cout << "\n";
    resetColor();
}

void printLogo() {
    setColor(CLR_CYAN);
    std::cout << R"(
  ╔══════════════════════════════════════════════════════════════╗
  ║  ███████╗██╗  ██╗ █████╗ ███╗   ███╗                        ║
  ║  ██╔════╝╚██╗██╔╝██╔══██╗████╗ ████║                        ║
  ║  █████╗   ╚███╔╝ ███████║██╔████╔██║                        ║
  ║  ██╔══╝   ██╔██╗ ██╔══██║██║╚██╔╝██║                        ║
  ║  ███████╗██╔╝ ██╗██║  ██║██║ ╚═╝ ██║                        ║
  ║  ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝                        ║
  ╠══════════════════════════════════════════════════════════════╣
  ║         M A S T E R    P R O                                 ║
  ╠══════════════════════════════════════════════════════════════╣
  ║   Intelligent University Examination Scheduling &            ║
  ║               Management System                              ║
  ╚══════════════════════════════════════════════════════════════╝
)";
    resetColor();
}

void showLoadingBar(const std::string& label, int durationMs) {
    const int barWidth = 40;
    hideCursor();
    setColor(EM_COLOR_HIGHLIGHT);
    std::cout << "\n  " << label << "\n  [";
    setColor(COLOR_BORDER);
    std::cout << std::string(barWidth, ' ') << "] 0%";
    int stepMs = durationMs / barWidth;
    for (int i = 1; i <= barWidth; i++) {
        Sleep(stepMs);
        CONSOLE_SCREEN_BUFFER_INFO csbi;
        GetConsoleScreenBufferInfo(hConsole, &csbi);
        COORD pos = {2, (SHORT)(csbi.dwCursorPosition.Y)};
        SetConsoleCursorPosition(hConsole, pos);
        setColor(EM_COLOR_HIGHLIGHT);
        std::cout << "[";
        setColor(CLR_GREEN);
        std::cout << std::string(i, '\xDB');
        setColor(COLOR_BORDER);
        std::cout << std::string(barWidth - i, '\xB2');
        setColor(EM_COLOR_HIGHLIGHT);
        std::cout << "] ";
        setColor(CLR_WHITE);
        std::cout << std::setw(3) << (i * 100 / barWidth) << "%";
        std::cout.flush();
    }
    std::cout << "\n";
    showCursor();
    resetColor();
}

void showSpinner(const std::string& label, int durationMs) {
    const char frames[] = {'|', '/', '-', '\\'};
    hideCursor();
    int steps = durationMs / 100;
    for (int i = 0; i < steps; i++) {
        setColor(EM_COLOR_HIGHLIGHT);
        std::cout << "\r  " << frames[i % 4] << "  " << label << "  ";
        std::cout.flush();
        Sleep(100);
    }
    std::cout << "\r  " << std::string(label.size() + 10, ' ') << "\r";
    showCursor();
    resetColor();
}

void showWelcomeScreen() {
    SetConsoleOutputCP(437);
    clearScreen();
    printLogo();

    std::string dt = getCurrentDate();
    std::string tm = getCurrentTime();

    setColor(COLOR_BORDER);
    std::cout << "  \xC9" << std::string(62, '\xCD') << "\xBB\n";
    setColor(CLR_WHITE);
    std::cout << "  \xBA";
    setColor(CLR_YELLOW);
    std::cout << "  Date: " << std::left << std::setw(14) << dt;
    setColor(CLR_WHITE);
    std::cout << "  Time: ";
    setColor(CLR_GREEN);
    std::cout << std::setw(10) << tm;
    setColor(CLR_DARK_GRAY);
    std::cout << "  v1.0.0  ";
    setColor(COLOR_BORDER);
    std::cout << "              \xBA\n";
    setColor(COLOR_BORDER);
    std::cout << "  \xC8" << std::string(62, '\xCD') << "\xBC\n";
    resetColor();

    showLoadingBar("  Initializing ExamMaster Pro...", 2500);

    std::cout << "\n\n";
    printCentered("Press ENTER to Continue...", 62, CLR_YELLOW);
    resetColor();
    std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
    std::cin.get();
}

void printTableHeader(const std::vector<Column>& cols) {
    setColor(COLOR_BORDER);
    std::cout << "  +";
    for (auto& c : cols) std::cout << std::string(c.width + 2, '-') << "+";
    std::cout << "\n  |";
    setColor(CLR_YELLOW);
    for (auto& c : cols) {
        int pad = (c.width - (int)c.header.size()) / 2;
        std::cout << " " << std::string(pad, ' ') << c.header
                  << std::string(c.width - pad - (int)c.header.size(), ' ') << " ";
        setColor(COLOR_BORDER); std::cout << "|"; setColor(CLR_YELLOW);
    }
    setColor(COLOR_BORDER);
    std::cout << "\n  +";
    for (auto& c : cols) std::cout << std::string(c.width + 2, '=') << "+";
    std::cout << "\n";
    resetColor();
}

void printTableRow(const std::vector<std::string>& cells, const std::vector<Column>& cols) {
    setColor(COLOR_BORDER);
    std::cout << "  |";
    resetColor();
    for (size_t i = 0; i < cols.size() && i < cells.size(); i++) {
        std::string cell = cells[i];
        if ((int)cell.size() > cols[i].width) cell = cell.substr(0, cols[i].width - 3) + "...";
        if (cols[i].rightAlign)
            std::cout << " " << std::right << std::setw(cols[i].width) << cell << " ";
        else
            std::cout << " " << std::left << std::setw(cols[i].width) << cell << " ";
        setColor(COLOR_BORDER); std::cout << "|"; resetColor();
    }
    std::cout << "\n";
}

void printTableFooter(const std::vector<Column>& cols) {
    setColor(COLOR_BORDER);
    std::cout << "  +";
    for (auto& c : cols) std::cout << std::string(c.width + 2, '-') << "+";
    std::cout << "\n";
    resetColor();
}

std::string getString(const std::string& prompt, bool allowEmpty) {
    std::string val;
    while (true) {
        setColor(COLOR_PROMPT);
        std::cout << "  " << prompt;
        setColor(CLR_WHITE);
        std::getline(std::cin, val);
        val = trim(val);
        if (val.empty() && !allowEmpty) {
            printError("Input cannot be empty. Please try again.");
            continue;
        }
        return val;
    }
}

int getInt(const std::string& prompt, int minVal, int maxVal) {
    while (true) {
        setColor(COLOR_PROMPT);
        std::cout << "  " << prompt;
        setColor(CLR_WHITE);
        std::string line;
        std::getline(std::cin, line);
        line = trim(line);
        try {
            int val = std::stoi(line);
            if (val < minVal || val > maxVal) {
                printError("Please enter a number between " + std::to_string(minVal) + " and " + std::to_string(maxVal) + ".");
                continue;
            }
            return val;
        } catch (...) {
            printError("Invalid number. Please try again.");
        }
    }
}

int getMenuChoice(const std::string& prompt, int minVal, int maxVal) {
    setColor(COLOR_BORDER);
    printThinSep();
    return getInt(prompt, minVal, maxVal);
}

bool getConfirmation(const std::string& msg) {
    setColor(COLOR_WARNING);
    std::cout << "\n  " << msg << " [Y/N]: ";
    setColor(CLR_WHITE);
    std::string ans;
    std::getline(std::cin, ans);
    ans = trim(ans);
    return (!ans.empty() && (ans[0] == 'y' || ans[0] == 'Y'));
}

std::string getPassword(const std::string& prompt) {
    setColor(COLOR_PROMPT);
    std::cout << "  " << prompt;
    setColor(CLR_WHITE);
    std::string pass;
    char ch;
    while ((ch = (char)_getch()) != '\r') {
        if (ch == '\b') {
            if (!pass.empty()) { pass.pop_back(); std::cout << "\b \b"; }
        } else if (ch >= 32) {
            pass += ch;
            std::cout << '*';
        }
    }
    std::cout << '\n';
    return pass;
}

bool isValidEmail(const std::string& email) {
    auto at = email.find('@');
    if (at == std::string::npos || at == 0) return false;
    auto dot = email.find('.', at);
    return dot != std::string::npos && dot < email.size() - 1;
}

bool isValidPhone(const std::string& phone) {
    if (phone.size() < 10 || phone.size() > 15) return false;
    for (char c : phone) if (!isdigit(c) && c != '+' && c != '-') return false;
    return true;
}

bool isValidDate(const std::string& date) {
    if (date.size() != 10) return false;
    if (date[2] != '-' || date[5] != '-') return false;
    try {
        int d = std::stoi(date.substr(0,2));
        int m = std::stoi(date.substr(3,2));
        int y = std::stoi(date.substr(6,4));
        return d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 2020;
    } catch (...) { return false; }
}

bool isValidTime(const std::string& t) {
    if (t.size() != 5 || t[2] != ':') return false;
    try {
        int h = std::stoi(t.substr(0,2));
        int m = std::stoi(t.substr(3,2));
        return h >= 0 && h <= 23 && m >= 0 && m <= 59;
    } catch (...) { return false; }
}

std::string getCurrentDate() {
    time_t now = time(nullptr);
    tm local;
    localtime_s(&local, &now);
    char buf[20];
    strftime(buf, sizeof(buf), "%d-%m-%Y", &local);
    return std::string(buf);
}

std::string getCurrentTime() {
    time_t now = time(nullptr);
    tm local;
    localtime_s(&local, &now);
    char buf[20];
    strftime(buf, sizeof(buf), "%H:%M:%S", &local);
    return std::string(buf);
}

std::string getCurrentDateTime() {
    return getCurrentDate() + " " + getCurrentTime();
}

int compareDates(const std::string& d1, const std::string& d2) {
    auto cvt = [](const std::string& d) {
        return d.substr(6,4) + d.substr(3,2) + d.substr(0,2);
    };
    std::string s1 = cvt(d1), s2 = cvt(d2);
    if (s1 < s2) return -1;
    if (s1 > s2) return 1;
    return 0;
}

int daysUntil(const std::string& date) {
    try {
        int d = std::stoi(date.substr(0,2));
        int m = std::stoi(date.substr(3,2));
        int y = std::stoi(date.substr(6,4));
        tm target = {};
        target.tm_mday = d; target.tm_mon = m-1; target.tm_year = y-1900;
        time_t tgt = mktime(&target);
        time_t now = time(nullptr);
        return (int)((tgt - now) / 86400);
    } catch (...) { return 0; }
}

std::string formatCountdown(int days) {
    if (days < 0) return "Exam passed";
    if (days == 0) return "TODAY!";
    if (days == 1) return "Tomorrow!";
    return std::to_string(days) + " days remaining";
}

std::string toUpper(const std::string& s) {
    std::string r = s;
    for (char& c : r) c = (char)toupper(c);
    return r;
}
std::string toLower(const std::string& s) {
    std::string r = s;
    for (char& c : r) c = (char)tolower(c);
    return r;
}
std::string trim(const std::string& s) {
    int a = 0, b = (int)s.size()-1;
    while (a <= b && isspace((unsigned char)s[a])) a++;
    while (b >= a && isspace((unsigned char)s[b])) b--;
    return s.substr(a, b-a+1);
}
std::string padRight(const std::string& s, int w) {
    if ((int)s.size() >= w) return s.substr(0,w);
    return s + std::string(w - s.size(), ' ');
}
std::string padLeft(const std::string& s, int w) {
    if ((int)s.size() >= w) return s.substr(0,w);
    return std::string(w - s.size(), ' ') + s;
}
std::vector<std::string> split(const std::string& s, char delim) {
    std::vector<std::string> v;
    std::stringstream ss(s);
    std::string token;
    while (std::getline(ss, token, delim)) v.push_back(token);
    return v;
}
std::string join(const std::vector<std::string>& v, const std::string& sep) {
    std::string r;
    for (size_t i = 0; i < v.size(); i++) {
        if (i) r += sep;
        r += v[i];
    }
    return r;
}
std::string generateId(const std::string& prefix, int number) {
    std::ostringstream oss;
    oss << prefix << std::setw(4) << std::setfill('0') << number;
    return oss.str();
}
bool containsIgnoreCase(const std::string& haystack, const std::string& needle) {
    std::string h = toLower(haystack), n = toLower(needle);
    return h.find(n) != std::string::npos;
}

} // namespace Utils