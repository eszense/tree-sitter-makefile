FROM node:latest

# Install build-essential for C/C++ compiler, needed by tree-sitter
RUN apt-get update && apt-get install -y \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspaces/tree-sitter-makefile

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application
COPY . .

# Generate the parser (needed for tree-sitter test)
RUN ./node_modules/.bin/tree-sitter generate

# Run tests by default
ENTRYPOINT ["npm", "test"]
