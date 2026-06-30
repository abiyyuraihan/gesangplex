CREATE TABLE "galleryImages" (
	"id" text PRIMARY KEY NOT NULL,
	"imageUrl" text NOT NULL,
	"description" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
