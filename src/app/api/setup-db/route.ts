import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

export async function GET() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const { error } = await supabase.rpc('exec_sql', {
    sql: `
      -- Enable Realtime for tables
      BEGIN;
        -- Create the publication if it doesn't exist
        DO $$
        BEGIN
          IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
            CREATE PUBLICATION supabase_realtime;
          END IF;
        END $$;

        -- Add tables to publication
        ALTER PUBLICATION supabase_realtime ADD TABLE messages;
        ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
        ALTER PUBLICATION supabase_realtime ADD TABLE conversation_participants;
        ALTER PUBLICATION supabase_realtime ADD TABLE users;
        ALTER PUBLICATION supabase_realtime ADD TABLE stories;
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      COMMIT;

      -- Function to update conversation updated_at
      CREATE OR REPLACE FUNCTION update_conversation_timestamp()
      RETURNS TRIGGER AS $$
      BEGIN
        UPDATE conversations
        SET updated_at = NOW()
        WHERE id = NEW.conversation_id;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      -- Trigger to update conversation updated_at on new message
      DROP TRIGGER IF EXISTS tr_update_conversation_timestamp ON messages;
      CREATE TRIGGER tr_update_conversation_timestamp
      AFTER INSERT ON messages
      FOR EACH ROW
      EXECUTE FUNCTION update_conversation_timestamp();
    `
  })

  if (error) {
    // If it fails because tables are already in publication, that's fine
    if (error.message.includes('already exists')) {
       return NextResponse.json({ success: true, message: "Realtime already configured" })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, message: "Realtime and triggers configured" })
}
