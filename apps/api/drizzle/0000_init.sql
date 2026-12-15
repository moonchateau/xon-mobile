CREATE TABLE "admin_log" (
	"id" text PRIMARY KEY NOT NULL,
	"action" text NOT NULL,
	"target" text NOT NULL,
	"note" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"admin_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "brand_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"brand_id" text NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"amount" bigint NOT NULL,
	"date" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"industry" text NOT NULL,
	"city" text NOT NULL,
	"email" text,
	"phone" text,
	"color" text NOT NULL,
	"rating" double precision NOT NULL,
	"reputation" integer NOT NULL,
	"package" text NOT NULL,
	"first_quest_approved" boolean NOT NULL,
	"total_quests" integer NOT NULL,
	"bio" text,
	"website" text,
	"address" text,
	"kyb" jsonb NOT NULL,
	"two_fa" boolean,
	"bad_brand" boolean,
	"blocked" boolean,
	"similar_to" text
);
--> statement-breakpoint
CREATE TABLE "dailies" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"xp" integer NOT NULL,
	"done" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disputes" (
	"id" text PRIMARY KEY NOT NULL,
	"pid" text NOT NULL,
	"opened_by" text NOT NULL,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"sla_due" timestamp with time zone NOT NULL,
	"winner" text,
	"note" text,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "fraud_flags" (
	"id" text PRIMARY KEY NOT NULL,
	"player_id" text NOT NULL,
	"related_id" text,
	"type" text NOT NULL,
	"severity" text NOT NULL,
	"detail" text NOT NULL,
	"status" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"pid" text,
	"appeal" jsonb
);
--> statement-breakpoint
CREATE TABLE "invites" (
	"id" text PRIMARY KEY NOT NULL,
	"quest_id" text NOT NULL,
	"player_id" text NOT NULL,
	"brand_id" text NOT NULL,
	"status" text NOT NULL,
	"date" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"recipient" text NOT NULL,
	"icon" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"read" boolean NOT NULL,
	"link" text
);
--> statement-breakpoint
CREATE TABLE "participations" (
	"id" text PRIMARY KEY NOT NULL,
	"quest_id" text NOT NULL,
	"player_id" text NOT NULL,
	"status" text NOT NULL,
	"progress" jsonb NOT NULL,
	"taken_at" timestamp with time zone NOT NULL,
	"locked_until" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"proof" jsonb,
	"checks" jsonb,
	"ai" jsonb,
	"reject_reason" text NOT NULL,
	"attempts" integer NOT NULL,
	"review" jsonb,
	"brand_rating" jsonb,
	"paid_at" timestamp with time zone,
	"xp_earned" integer NOT NULL,
	"auto_approve_at" timestamp with time zone,
	"auto_approved" boolean,
	"admin_approved" boolean,
	"dispute_id" text,
	"final" boolean
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"city" text NOT NULL,
	"interests" jsonb NOT NULL,
	"color" text NOT NULL,
	"xp" integer NOT NULL,
	"reputation" integer NOT NULL,
	"rating" double precision NOT NULL,
	"badges" jsonb NOT NULL,
	"title_badge" text,
	"streak" jsonb,
	"referral" jsonb,
	"kyc" jsonb NOT NULL,
	"wallets" jsonb,
	"push" jsonb,
	"bio" text,
	"joined" timestamp with time zone,
	"device" text,
	"flagged" boolean,
	"blocked" boolean,
	"is_new" boolean,
	CONSTRAINT "players_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "quests" (
	"id" text PRIMARY KEY NOT NULL,
	"brand_id" text NOT NULL,
	"title" text NOT NULL,
	"goal" text,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"location" text NOT NULL,
	"online" boolean NOT NULL,
	"map_pos" jsonb,
	"coords" jsonb,
	"radius" integer NOT NULL,
	"distance_km" double precision,
	"base_filled" integer NOT NULL,
	"status" text NOT NULL,
	"funded" boolean NOT NULL,
	"min_level" text NOT NULL,
	"difficulty" text NOT NULL,
	"duration_min" integer NOT NULL,
	"start_date" timestamp with time zone NOT NULL,
	"end_date" timestamp with time zone NOT NULL,
	"slots" integer NOT NULL,
	"reward" bigint NOT NULL,
	"xp" integer NOT NULL,
	"requirements" jsonb NOT NULL,
	"objectives" jsonb NOT NULL,
	"proof" jsonb NOT NULL,
	"proof_example" text,
	"player_filter" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"template" text,
	"admin_note" text
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" text PRIMARY KEY NOT NULL,
	"quest_id" text NOT NULL,
	"reported_by" text NOT NULL,
	"reason" text NOT NULL,
	"note" text NOT NULL,
	"status" text NOT NULL,
	"date" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "saving_targets" (
	"player_id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"emoji" text NOT NULL,
	"amount" bigint NOT NULL,
	"deadline" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "withdrawals" (
	"id" text PRIMARY KEY NOT NULL,
	"player_id" text NOT NULL,
	"amount" bigint NOT NULL,
	"date" timestamp with time zone NOT NULL,
	"bank" text NOT NULL,
	"status" text NOT NULL,
	"suspicious" text
);
--> statement-breakpoint
ALTER TABLE "brand_transactions" ADD CONSTRAINT "brand_transactions_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disputes" ADD CONSTRAINT "disputes_pid_participations_id_fk" FOREIGN KEY ("pid") REFERENCES "public"."participations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fraud_flags" ADD CONSTRAINT "fraud_flags_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_quest_id_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participations" ADD CONSTRAINT "participations_quest_id_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "participations" ADD CONSTRAINT "participations_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quests" ADD CONSTRAINT "quests_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_quest_id_quests_id_fk" FOREIGN KEY ("quest_id") REFERENCES "public"."quests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saving_targets" ADD CONSTRAINT "saving_targets_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "withdrawals" ADD CONSTRAINT "withdrawals_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "brand_transactions_brand_id_index" ON "brand_transactions" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "fraud_flags_player_id_index" ON "fraud_flags" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "invites_quest_id_player_id_index" ON "invites" USING btree ("quest_id","player_id");--> statement-breakpoint
CREATE INDEX "notifications_role_recipient_index" ON "notifications" USING btree ("role","recipient");--> statement-breakpoint
CREATE INDEX "participations_quest_id_index" ON "participations" USING btree ("quest_id");--> statement-breakpoint
CREATE INDEX "participations_player_id_index" ON "participations" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "participations_status_index" ON "participations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "quests_brand_id_index" ON "quests" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "quests_status_index" ON "quests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "withdrawals_player_id_index" ON "withdrawals" USING btree ("player_id");