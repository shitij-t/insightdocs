cmake_minimum_required(VERSION 3.14)
project(InsightDocsEngine)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# 1. Add the llama.cpp submodule
add_subdirectory(llama.cpp)

# 2. Add our main executable
add_executable(engine src/main.cpp)

# 3. Link llama.cpp to our executable
target_link_libraries(engine PRIVATE llama)
