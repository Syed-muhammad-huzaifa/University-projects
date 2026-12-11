#ifndef FOODLOOP_SCORING_ENGINE_HPP
#define FOODLOOP_SCORING_ENGINE_HPP

#include "../dsa/DynamicArray.hpp"
#include "../models/FoodLoopTypes.hpp"
#include <string>

namespace foodloop::core {

/**
 * @brief Calculates the urgency/priority score for a food item.
 * Formula from proposal:
 *   Score = 0.50 * E + 0.20 * Q + 0.20 * D + 0.10 * F
 * All components E, Q, D, F are normalized to [0, 100], where LOWER = MORE URGENT.
 */
class ScoringEngine {
public:
    static double clamp(double val, double minVal, double maxVal);

    // Optional area-to-area distance lookup (km)
    static double estimateAreaDistanceKm(const std::string& areaA, const std::string& areaB);

    static models::ScoreBreakdown computeScore(
        const models::FoodRecord& food,
        const dsa::DynamicArray<models::OrganizationRecord>& orgs);
};

}  // namespace foodloop::core

#endif
