#!/bin/bash

# Quick Start Guide for Freelancer Matching Platform
# This script helps you get started quickly

echo "🚀 Freelancer Matching Platform - Quick Start"
echo "=============================================="

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found!"
    echo ""
    echo "📋 Steps to get started:"
    echo "1. Copy .env.example to .env.local"
    echo "2. Fill in your database URL:"
    echo "   DATABASE_URL='mysql://user:password@localhost:3306/freelancer_db'"
    echo ""
    echo "3. Get Google OAuth credentials from:"
    echo "   https://console.cloud.google.com/apis/credentials"
    echo ""
    echo "4. Get Claude API key from:"
    echo "   https://console.anthropic.com/keys"
    echo ""
    echo "5. Generate JWT and NextAuth secrets:"
    echo "   JWT_SECRET=$(openssl rand -base64 32)"
    echo "   NEXTAUTH_SECRET=$(openssl rand -base64 32)"
    echo ""
    echo "6. Run this script again"
    exit 1
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check database connection
echo "🔗 Setting up database..."
npm run db:push

# Build the project
echo "🔨 Building project..."
npm run build

# Start development server
echo "✅ All set! Starting development server..."
echo ""
echo "🌐 Open http://localhost:3000 in your browser"
echo ""
echo "📝 API Documentation available at http://localhost:3000/api"

npm run dev
