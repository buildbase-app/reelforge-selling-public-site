-- CreateTable
CREATE TABLE "OrderBilling" (
    "userId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "company" TEXT,
    "address" TEXT,
    "vatId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,

    PRIMARY KEY ("userId", "orderId")
);
