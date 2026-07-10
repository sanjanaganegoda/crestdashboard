#!/bin/bash

# Variables
SERVICE_NAME=$1  # Service name passed as the first argument

if [ -z "$SERVICE_NAME" ]; then
  echo "Usage: ./run-tests.sh <service-name>"
  exit 1
fi

TEST_DIR="./${SERVICE_NAME}/tests"

echo "Running tests for Service: ${SERVICE_NAME}"

# Check if the test directory exists
if [ ! -d "$TEST_DIR" ]; then
  echo "Test directory does not exist for service ${SERVICE_NAME}."
  exit 1
fi

# Run tests using pytest
pytest ${TEST_DIR}

if [ $? -eq 0 ]; then
  echo "All tests passed for service ${SERVICE_NAME}!"
else
  echo "Some tests failed for service ${SERVICE_NAME}."
  exit 1
fi
