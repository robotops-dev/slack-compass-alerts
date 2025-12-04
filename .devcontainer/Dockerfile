# Use the Ubuntu base image
FROM ubuntu:22.04

# Download development tools
RUN apt-get update && \
    apt-get install -y curl git unzip ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Run the container as a user
RUN useradd -m -s /bin/bash slackdev && \
    chown slackdev /usr/local/bin
USER slackdev

# Install the project runtime (Deno) and add it to the PATH
RUN DENO_INSTALL="/home/slackdev/.deno" curl -fsSL https://deno.land/install.sh | sh -s -- -y
ENV DENO_INSTALL=/home/slackdev/.deno
ENV PATH=${DENO_INSTALL}/bin:${PATH}

# Set the working directory
WORKDIR /workspaces

# Install the Slack CLI
RUN curl -fsSL https://downloads.slack-edge.com/slack-cli/install.sh | bash
