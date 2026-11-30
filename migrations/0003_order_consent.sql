-- CreateTable
CREATE TABLE "OrderConsent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "termsVersion" TEXT NOT NULL,
    "licenceVersion" TEXT NOT NULL,
    "refundVersion" TEXT,
    "noncommercial" BOOLEAN NOT NULL DEFAULT false,
    "acceptedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderConsent_orderId_key" ON "OrderConsent"("orderId");

-- CreateIndex
CREATE INDEX "OrderConsent_acceptedAt_idx" ON "OrderConsent"("acceptedAt");
