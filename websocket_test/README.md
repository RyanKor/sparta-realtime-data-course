# Real-time Communication Demo (Polling, WebSocket, SSE)

This project demonstrates three real-time communication patterns: Short Polling, WebSocket, and Server-Sent Events (SSE).

## Prerequisites

- Node.js (v14 or higher)
- npm

## Installation

1.  Clone the repository or copy the files to your server.
2.  Navigate to the project directory.
3.  Install dependencies:
    ```bash
    npm install
    ```

## Running Locally

Start the server:
```bash
npm start
```
Open your browser and navigate to `http://localhost:3000`.

## Deploying to EC2

1.  **Launch an EC2 Instance**:
    - Amazon Linux 2 or Ubuntu is recommended.
    - Ensure you have SSH access.

2.  **Install Node.js**:
    - **Amazon Linux 2**:
      ```bash
      curl -sL https://rpm.nodesource.com/setup_16.x | sudo bash -
      sudo yum install -y nodejs
      ```
    - **Ubuntu**:
      ```bash
      curl -fsSL https://deb.nodesource.com/setup_16.x | sudo -E bash -
      sudo apt-get install -y nodejs
      ```

3.  **Copy Project Files**:
    - You can use `git clone` if you push this to a repo, or `scp` to upload the files.

4.  **Install Dependencies**:
    ```bash
    cd websocket_test
    npm install
    ```

5.  **Start the Server**:
    - For a simple test:
      ```bash
      node server.js
      ```
    - For production (keeps running after you exit SSH):
      ```bash
      sudo npm install -g pm2
      pm2 start server.js
      ```

6.  **Configure Security Group**:
    - Go to the AWS Console -> EC2 -> Security Groups.
    - Edit the Inbound rules for your instance's security group.
    - Add a rule:
      - **Type**: Custom TCP
      - **Port**: 3000
      - **Source**: Anywhere (0.0.0.0/0) or your IP.

7.  **Access the Application**:
    - Open your browser and go to `http://<your-ec2-public-ip>:3000`.

## Features

- **Short Polling**: Client sends a request every 2 seconds.
- **WebSocket**: Persistent bidirectional connection.
- **Server-Sent Events (SSE)**: Server pushes updates to the client over a single HTTP connection.
