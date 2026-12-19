-- Saneamiento de tipos e índices del modelo (#225).
-- Los arreglos JSON guardados como texto pasan a TEXT[] conservando los datos
-- (el SQL que genera Prisma borra y recrea las columnas, y los perdería).


-- Project.technologies: texto JSON -> TEXT[]
ALTER TABLE "Project" ADD COLUMN "technologies_nueva" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "Project"
SET "technologies_nueva" = ARRAY(SELECT jsonb_array_elements_text("technologies"::jsonb))
WHERE "technologies" IS NOT NULL AND btrim("technologies") NOT IN ('', '[]');

ALTER TABLE "Project" DROP COLUMN "technologies";
ALTER TABLE "Project" RENAME COLUMN "technologies_nueva" TO "technologies";

-- ProjectSection.images: texto JSON -> TEXT[]
ALTER TABLE "ProjectSection" ADD COLUMN "images_nueva" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "ProjectSection"
SET "images_nueva" = ARRAY(SELECT jsonb_array_elements_text("images"::jsonb))
WHERE "images" IS NOT NULL AND btrim("images") NOT IN ('', '[]');

ALTER TABLE "ProjectSection" DROP COLUMN "images";
ALTER TABLE "ProjectSection" RENAME COLUMN "images_nueva" TO "images";

-- ProjectSubsection.images: texto JSON -> TEXT[]
ALTER TABLE "ProjectSubsection" ADD COLUMN "images_nueva" TEXT[] DEFAULT ARRAY[]::TEXT[];

UPDATE "ProjectSubsection"
SET "images_nueva" = ARRAY(SELECT jsonb_array_elements_text("images"::jsonb))
WHERE "images" IS NOT NULL AND btrim("images") NOT IN ('', '[]');

ALTER TABLE "ProjectSubsection" DROP COLUMN "images";
ALTER TABLE "ProjectSubsection" RENAME COLUMN "images_nueva" TO "images";

-- Transaction.amount: Float -> Decimal(12,2), redondeando a centavos
ALTER TABLE "Transaction" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2) USING ROUND("amount"::numeric, 2);

-- CreateIndex
CREATE INDEX "Project_clientId_idx" ON "Project"("clientId");

-- CreateIndex
CREATE INDEX "Project_status_idx" ON "Project"("status");

-- CreateIndex
CREATE INDEX "ProjectImage_projectId_idx" ON "ProjectImage"("projectId");

-- CreateIndex
CREATE INDEX "ProjectSection_projectId_idx" ON "ProjectSection"("projectId");

-- CreateIndex
CREATE INDEX "ProjectSubsection_sectionId_idx" ON "ProjectSubsection"("sectionId");

-- CreateIndex
CREATE INDEX "Testimonial_clientId_idx" ON "Testimonial"("clientId");

-- CreateIndex
CREATE INDEX "Transaction_date_idx" ON "Transaction"("date");

-- CreateIndex
CREATE INDEX "Transaction_projectId_idx" ON "Transaction"("projectId");

-- CreateIndex
CREATE INDEX "Transaction_clientId_idx" ON "Transaction"("clientId");

