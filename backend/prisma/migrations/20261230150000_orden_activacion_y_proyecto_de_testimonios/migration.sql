-- Testimonios: orden, activación y proyecto al que se refieren (#228).
ALTER TABLE "Testimonial" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "projectId" TEXT;

CREATE INDEX "Testimonial_projectId_idx" ON "Testimonial"("projectId");

ALTER TABLE "Testimonial" ADD CONSTRAINT "Testimonial_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
