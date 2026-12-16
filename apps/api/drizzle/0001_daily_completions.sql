CREATE TABLE "daily_completions" (
	"player_id" text NOT NULL,
	"daily_id" text NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "daily_completions_player_id_daily_id_day_pk" PRIMARY KEY("player_id","daily_id","day")
);
--> statement-breakpoint
DROP INDEX "participations_quest_id_index";--> statement-breakpoint
ALTER TABLE "daily_completions" ADD CONSTRAINT "daily_completions_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "participations_quest_id_player_id_index" ON "participations" USING btree ("quest_id","player_id");