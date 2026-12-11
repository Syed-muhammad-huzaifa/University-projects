#include "../../include/core/ScoringEngine.hpp"
#include "../../include/dsa/Algorithms.hpp"
#include <cmath>

namespace foodloop::core {

double ScoringEngine::clamp(double val, double minVal, double maxVal) {
    if (val < minVal) return minVal;
    if (val > maxVal) return maxVal;
    return val;
}

double ScoringEngine::estimateAreaDistanceKm(const std::string& areaA, const std::string& areaB) {
    std::string a = dsa::toLowerCopy(areaA);
    std::string b = dsa::toLowerCopy(areaB);
    if (a.empty() || b.empty()) return 8.0;
    if (a == b) return 2.0;

    // Simple deterministic area table for common city zones
    auto zoneIndex = [](const std::string& z) -> int {
        if (z.find("clifton") != std::string::npos || z.find("defence") != std::string::npos || z.find("dha") != std::string::npos) return 0;
        if (z.find("saddar") != std::string::npos || z.find("downtown") != std::string::npos) return 1;
        if (z.find("gulshan") != std::string::npos || z.find("johar") != std::string::npos) return 2;
        if (z.find("nazimabad") != std::string::npos || z.find("north") != std::string::npos) return 3;
        if (z.find("korangi") != std::string::npos || z.find("malir") != std::string::npos) return 4;
        return -1;
    };

    int za = zoneIndex(a);
    int zb = zoneIndex(b);
    if (za >= 0 && zb >= 0) {
        static const double distTable[5][5] = {
            {2.0,  5.5, 11.0, 15.0, 14.0},
            {5.5,  2.0,  8.5, 10.5, 12.0},
            {11.0, 8.5,  2.0,  6.5, 10.0},
            {15.0, 10.5, 6.5,  2.0, 16.5},
            {14.0, 12.0, 10.0, 16.5, 2.0}
        };
        return distTable[za][zb];
    }
    return 7.5;
}

models::ScoreBreakdown ScoringEngine::computeScore(
    const models::FoodRecord& food,
    const dsa::DynamicArray<models::OrganizationRecord>& orgs) {
    models::ScoreBreakdown sb;

    // 1. E (Expiry Urgency, 0-100): 0h -> 0 (most urgent), >=72h -> 100.
    // Square-root curve gives sharper urgency separation for items expiring within hours.
    sb.expiryScore = std::sqrt(clamp(food.expiryHoursLeft / 72.0, 0.0, 1.0)) * 100.0;

    // 2. Q (Quantity, 0-100): larger quantity -> lower score (more meals saved)
    // Scale capped at 200 servings
    double qtyRatio = clamp(static_cast<double>(food.quantity) / 200.0, 0.0, 1.0);
    sb.quantityScore = clamp(100.0 - (qtyRatio * 100.0), 0.0, 100.0);

    // 3. D (Demand, 0-100) & 4. F (Delivery Feasibility, 0-100)
    int highestDemand = 50;
    double nearestDistKm = 10.0;

    if (!orgs.empty()) {
        highestDemand = 0;
        nearestDistKm = 1e9;
        for (int i = 0; i < orgs.size(); ++i) {
            // Skip org that just failed this exact item if there are alternatives
            if (food.status == models::FoodStatus::Failed &&
                food.assignedOrgId == orgs[i].orgId &&
                orgs.size() > 1) {
                continue;
            }
            if (orgs[i].demandLevel > highestDemand) {
                highestDemand = orgs[i].demandLevel;
            }
            double dist = orgs[i].distanceKm;
            if (!food.area.empty() && !orgs[i].area.empty()) {
                double areaDist = estimateAreaDistanceKm(food.area, orgs[i].area);
                dist = (dist + areaDist) / 2.0;
            }
            if (dist < nearestDistKm) {
                nearestDistKm = dist;
            }
        }
        if (nearestDistKm > 1e8) {
            nearestDistKm = orgs[0].distanceKm;
            highestDemand = orgs[0].demandLevel;
        }
    }

    sb.demandScore = clamp(100.0 - static_cast<double>(highestDemand), 0.0, 100.0);
    // Distance normalized over 30 km scale: longer distance -> higher score (harder delivery)
    sb.feasibilityScore = clamp((nearestDistKm / 30.0) * 100.0, 0.0, 100.0);

    sb.totalScore =
        0.50 * sb.expiryScore +
        0.20 * sb.quantityScore +
        0.20 * sb.demandScore +
        0.10 * sb.feasibilityScore;

    // Round to 2 decimals for clean display and deterministic comparison
    sb.expiryScore = std::round(sb.expiryScore * 100.0) / 100.0;
    sb.quantityScore = std::round(sb.quantityScore * 100.0) / 100.0;
    sb.demandScore = std::round(sb.demandScore * 100.0) / 100.0;
    sb.feasibilityScore = std::round(sb.feasibilityScore * 100.0) / 100.0;
    sb.totalScore = std::round(sb.totalScore * 100.0) / 100.0;

    return sb;
}

}  // namespace foodloop::core
