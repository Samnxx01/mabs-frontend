#!/bin/sh
set -eu

# Estas variables son del servidor; nunca se incluyen en el bundle de React.
export BACKEND_ORIGIN="${BACKEND_ORIGIN:-https://server-mabs-1.onrender.com}"
export STATIC_ROOT="${STATIC_ROOT:-/home/site/wwwroot}"
exec node /home/site/wwwroot/azure-static-server.mjs
