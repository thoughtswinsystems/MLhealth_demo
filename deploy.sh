#!/bin/bash

# Ensure we're in the right directory
cd /home/site/wwwroot

# Check if node_modules exists and is not empty
if [ ! -d "node_modules" ] || [ -z "$(ls -A node_modules)" ]; then
    echo "Installing npm dependencies..."
    npm install --production
else
    echo "Dependencies already installed, skipping npm install..."
fi

echo "Deployment completed successfully. Application will be started by Azure App Service."