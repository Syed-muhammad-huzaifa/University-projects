CXX := g++
CXXFLAGS := -std=c++17 -Wall -Wextra -O2 -Iinclude $(if $(filter Windows_NT,$(OS)),-static,)

CORE_SRCS := src/core/ScoringEngine.cpp src/core/FoodLoopSystem.cpp
HEADERS := $(wildcard include/*/*.hpp)

# Works with GNU make on Linux/macOS and with make from MSYS2/MinGW on Windows.
# (No `make`? Run `npm run engine:build` inside ../web instead.)
EXE := $(if $(filter Windows_NT,$(OS)),.exe,)

all: bin/foodloop_cli$(EXE) bin/foodloop_bridge$(EXE) bin/foodloop_tests$(EXE)

bin:
	mkdir -p bin

bin/foodloop_cli$(EXE): $(CORE_SRCS) src/main_console.cpp $(HEADERS) | bin
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) src/main_console.cpp -o $@

bin/foodloop_bridge$(EXE): $(CORE_SRCS) src/main_bridge.cpp $(HEADERS) | bin
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) src/main_bridge.cpp -o $@

bin/foodloop_tests$(EXE): $(CORE_SRCS) tests/test_dsa.cpp $(HEADERS) | bin
	$(CXX) $(CXXFLAGS) $(CORE_SRCS) tests/test_dsa.cpp -o $@

test: bin/foodloop_tests$(EXE)
	./bin/foodloop_tests$(EXE)

clean:
	rm -rf bin

.PHONY: all test clean
