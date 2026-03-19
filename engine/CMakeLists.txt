cmake_minimum_required(VERSION 3.14)
project(InsightDocsEngine)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)


set(LLAMA_BUILD_SERVER ON CACHE BOOL "build server example" FORCE)
set(LLAMA_BUILD_EXAMPLES ON CACHE BOOL "build examples" FORCE)
set(LLAMA_BUILD_COMMON ON CACHE BOOL "build common utils library" FORCE)
set(LLAMA_BUILD_TOOLS ON CACHE BOOL "build tools" FORCE)
# 1. Add the llama.cpp submodule
add_subdirectory(llama.cpp)

# 2. Add our main executable
add_executable(engine src/main.cpp)

# 3. Link llama.cpp to our executable
target_link_libraries(engine PRIVATE llama)
