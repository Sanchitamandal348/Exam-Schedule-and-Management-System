#pragma once
#ifndef UTILS_H
#define UTILS_H

#include <windows.h>
#include <iostream>
#include <string>
#include <vector>
#include <sstream>
#include <iomanip>
#include <ctime>
#include <algorithm>
#include <functional>
#include <limits>

// ─── Console Color Constants ──────────────────────────────────────────────────
#define CLR_BLACK       0
#define CLR_DARK_BLUE   1
#define CLR_DARK_GREEN  2
#define CLR_DARK_CYAN   3
#define CLR_DARK_RED    4
#define CLR_DARK_MAGENTA 5
#define CLR_DARK_YELLOW 6
#define CLR_GRAY        7
#define CLR_DARK_GRAY   8
#define CLR_BLUE        9
#define CLR_GREEN       10
#define CLR_CYAN        11
#define CLR_RED         12
#define CLR_MAGENTA     13
#define CLR_YELLOW      14
#define CLR_WHITE       15

// ─── UI Color Roles ────────────────────────────────────────────────────────────
// Note: Prefixed EM_ to avoid winuser.h conflicts (COLOR_MENU, COLOR_HIGHLIGHT)
#define COLOR_HEADER      CLR_CYAN
#define COLOR_NORMAL      CLR_WHITE
#define COLOR_SUCCESS     CLR_GREEN
#define COLOR_ERROR       CLR_RED
#define COLOR_WARNING     CLR_YELLOW
#define COLOR_BORDER      CLR_DARK_CYAN
#define COLOR_PROMPT      CLR_WHITE
#define COLOR_TITLE       CLR_CYAN
#define EM_COLOR_MENU     CLR_WHITE
#define EM_COLOR_HIGHLIGHT CLR_YELLOW
#define COLOR_DIM         CLR_GRAY

namespace Utils {

    // ─── Console Control ───────────────────────────────────────────────────────
    void setColor(int foreground, int background = 0);
    void resetColor();
    void clearScreen();
    void setCursorPosition(int x, int y);
    void hideCursor();
    void showCursor();
    void pauseForEnter(const std::string& msg = "Press ENTER to continue...");
    void pause(int ms);

    // ─── UI Printing ───────────────────────────────────────────────────────────
    void printHeader(const std::string& title, int width = 62);
    void printSeparator(char ch = '=', int width = 62);
    void printThinSep(int width = 62);
    void printBoxLine(const std::string& text, int width = 62, int textColor = CLR_WHITE);
    void printCentered(const std::string& text, int width = 62, int color = CLR_WHITE);
    void printSuccess(const std::string& msg);
    void printError(const std::string& msg);
    void printWarning(const std::string& msg);
    void printInfo(const std::string& msg);
    void printBreadcrumb(const std::vector<std::string>& path);

    // ─── Welcome Screen ────────────────────────────────────────────────────────
    void showWelcomeScreen();
    void showLoadingBar(const std::string& label, int durationMs = 2000);
    void showSpinner(const std::string& label, int durationMs = 1000);

    // ─── Table Printing ────────────────────────────────────────────────────────
    struct Column {
        std::string header;
        int width;
        bool rightAlign = false;
    };
    void printTableHeader(const std::vector<Column>& cols);
    void printTableRow(const std::vector<std::string>& cells, const std::vector<Column>& cols);
    void printTableFooter(const std::vector<Column>& cols);

    // ─── Input Helpers ─────────────────────────────────────────────────────────
    std::string getString(const std::string& prompt, bool allowEmpty = false);
    int getInt(const std::string& prompt, int minVal = INT_MIN, int maxVal = INT_MAX);
    int getMenuChoice(const std::string& prompt, int minVal, int maxVal);
    bool getConfirmation(const std::string& msg);
    std::string getPassword(const std::string& prompt);

    // ─── Validation ────────────────────────────────────────────────────────────
    bool isValidEmail(const std::string& email);
    bool isValidPhone(const std::string& phone);
    bool isValidDate(const std::string& date);  // DD-MM-YYYY
    bool isValidTime(const std::string& time);  // HH:MM

    // ─── Date/Time Utilities ───────────────────────────────────────────────────
    std::string getCurrentDate();   // DD-MM-YYYY
    std::string getCurrentTime();   // HH:MM:SS
    std::string getCurrentDateTime();
    int compareDates(const std::string& d1, const std::string& d2); // -1,0,1
    int daysUntil(const std::string& date);
    std::string formatCountdown(int days);

    // ─── String Utilities ──────────────────────────────────────────────────────
    std::string toUpper(const std::string& s);
    std::string toLower(const std::string& s);
    std::string trim(const std::string& s);
    std::string padRight(const std::string& s, int width);
    std::string padLeft(const std::string& s, int width);
    std::vector<std::string> split(const std::string& s, char delim);
    std::string join(const std::vector<std::string>& v, const std::string& sep);
    std::string generateId(const std::string& prefix, int number);
    bool containsIgnoreCase(const std::string& haystack, const std::string& needle);

    // ─── ASCII Art ─────────────────────────────────────────────────────────────
    void printLogo();
}

#endif // UTILS_H