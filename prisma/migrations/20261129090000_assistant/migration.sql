-- Ask Coverboard, the leave assistant. Off for every team until an admin
-- turns it on; sickness questions off by default (health data).
ALTER TABLE "Organization" ADD COLUMN "assistantEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Organization" ADD COLUMN "assistantSicknessEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Organization" ADD COLUMN "assistantTeamQuestions" BOOLEAN NOT NULL DEFAULT true;

CREATE TYPE "AssistantRating" AS ENUM ('UP', 'DOWN');

CREATE TABLE "AssistantPolicySection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AssistantPolicySection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AssistantPolicySection_organizationId_number_key" ON "AssistantPolicySection"("organizationId", "number");
ALTER TABLE "AssistantPolicySection" ADD CONSTRAINT "AssistantPolicySection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AssistantUsage" (
    "organizationId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "questions" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "AssistantUsage_pkey" PRIMARY KEY ("organizationId", "month")
);
ALTER TABLE "AssistantUsage" ADD CONSTRAINT "AssistantUsage_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AssistantGap" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AssistantGap_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AssistantGap_organizationId_createdAt_idx" ON "AssistantGap"("organizationId", "createdAt");
ALTER TABLE "AssistantGap" ADD CONSTRAINT "AssistantGap_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AssistantFeedback" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "rating" "AssistantRating" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AssistantFeedback_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AssistantFeedback_organizationId_messageId_key" ON "AssistantFeedback"("organizationId", "messageId");
ALTER TABLE "AssistantFeedback" ADD CONSTRAINT "AssistantFeedback_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
