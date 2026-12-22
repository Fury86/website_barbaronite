ALTER TABLE "activities" ADD COLUMN "seo_title" varchar(120) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "seo_description" varchar(300) DEFAULT '' NOT NULL;