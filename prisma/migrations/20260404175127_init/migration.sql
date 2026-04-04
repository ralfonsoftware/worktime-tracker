-- CreateEnum
CREATE TYPE "Bundesland" AS ENUM ('BB', 'BE', 'BW', 'BY', 'HB', 'HE', 'HH', 'MV', 'NI', 'NW', 'RP', 'SH', 'SL', 'SN', 'ST', 'TH');

-- CreateEnum
CREATE TYPE "TransportMode" AS ENUM ('OEFFENTLICH', 'MIETWAGEN', 'FAHRRAD', 'ZU_FUSS', 'EIGENES_FAHRZEUG');

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bundesland" "Bundesland" NOT NULL,
    "homeStreet" TEXT NOT NULL,
    "homePostalCode" TEXT NOT NULL,
    "homeCity" TEXT NOT NULL,
    "officeLocation" TEXT NOT NULL,
    "officeStreet" TEXT NOT NULL,
    "officePostalCode" TEXT NOT NULL,
    "officeCity" TEXT NOT NULL,
    "oneWayDistanceKm" DECIMAL(6,2),
    "defaultTransportModes" "TransportMode"[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OfficeVisit" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "transportModes" "TransportMode"[],
    "costsEur" DECIMAL(8,2),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OfficeVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SickPeriod" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "workingDays" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SickPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacationPeriod" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "workingDays" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VacationPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OfficeVisit_userId_date_key" ON "OfficeVisit"("userId", "date");
