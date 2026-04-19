# Deploying QRCloud to Google Cloud with CI/CD

## High-Level Architecture Overview

Here is exactly how your deployment and cloud architecture will look once we set it up. We will use **GitHub Actions** as the bridge between your code and **Google Cloud Run**.

```mermaid
flowchart TD
    subgraph Local Environment
        A[Developer Laptop] -- `git push` --> B(GitHub Repository)
    end

    subgraph CI/CD Pipeline (GitHub Actions)
        B -- Triggers Workflow --> C{Build Phase}
        C -- Reads Code & Dockerfiles --> D[Build Docker Images]
        D -- Securely Authenticates --> E[Push to GCP Artifact Registry]
    end

    subgraph Google Cloud Platform (GCP)
        E --> F[(Artifact Registry)]
        F -- Triggers Release --> G{Deploy Phase}
        G --> H[Cloud Run: Backend API]
        G --> I[Cloud Run: Frontend Next.js]
    end
    
    subgraph GCP Environment & Secrets
        J[(Google Secret Manager)] -. Injects .env & Keys .-> H
        J -. Injects .env .-> I
    end

    H <--> K[(Firebase/Firestore DB)]
```

### What does this mean for you?
1. **Zero-Downtime Updates:** Whenever you type `git push origin main`, GitHub will securely zip up your code into a "shipping container" (Docker Image).
2. **Auto-Scaling Infrastructure:** Cloud Run spins up multiple copies of your app if 1,000 visitors arrive at once, but automatically shuts down to 0 servers (costing you $0) if no one is visiting in the middle of the night.
3. **Complete Security:** Your `serviceAccountKey.json` and `.env` passwords will never be visible on GitHub. We will store them deep inside Google Secret Manager or GitHub Secrets, where they are injected invisibly at runtime.

---

## Step-by-Step Setup Plan

If this architecture looks good to you, I will orchestrate the setup in the exact following order:

### 1. Code Preparation (What I will do for you)
- I will commit our recent "Overstay Feature" changes to a new branch (e.g., `feature/overstay-limits`).
- I will create a `Dockerfile` inside `/backend` and `/frontend`.
- I will create the GitHub Actions workflow file `.github/workflows/deploy.yml`.

### 2. Cloud Configuration (What you will do)
- You will go to **Google Cloud Console**, create a Project, and enable the **Cloud Run** and **Artifact Registry** APIs.
- You will create a **Service Account** in Google Cloud and generate a key (so GitHub is allowed to talk to Google Cloud).
- You will go to your GitHub repository -> Settings -> Secrets, and paste in the Service Account Key, your `.env` variables, and the contents of your `serviceAccountKey.json`.

---

## Ready to Proceed?
To start building this out, I just need you to answer:
1. **Are you okay keeping this codebase on GitHub to utilize GitHub Actions?**
2. **Do you want me to automatically run the `git` commands right now to lock in our new delivery features?**
