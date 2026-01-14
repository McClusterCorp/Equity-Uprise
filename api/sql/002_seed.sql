INSERT INTO users (email, password_hash, phone, phone_verified, role, tier)
VALUES
  (
    'admin@equityuprise.local',
    'pbkdf2$120000$d72222c359fa9a265a268e17dfc51131$2658b62e674603c65d3c09640ccf7271b2fb4bcc5089288ced84a1ecf23034b5',
    '+15550000001',
    true,
    'super_admin',
    'paid'
  ),
  (
    'moderator@equityuprise.local',
    'pbkdf2$120000$d72222c359fa9a265a268e17dfc51131$2658b62e674603c65d3c09640ccf7271b2fb4bcc5089288ced84a1ecf23034b5',
    '+15550000002',
    true,
    'moderator',
    'paid'
  );

INSERT INTO creators (display_name, verified)
VALUES ('Equity Uprise Studio', true)
RETURNING id;

WITH studio AS (
  SELECT id FROM creators WHERE display_name = 'Equity Uprise Studio' LIMIT 1
)
INSERT INTO assets (creator_id, type, title, description, premium, hls_url, cover_url, duration_seconds, status)
VALUES
  (
    (SELECT id FROM studio),
    'album',
    'Uprise Vol. 1',
    'Launch album from Equity Uprise Studio.',
    true,
    'https://test-streams.mux.dev/audio-only/prog_index.m3u8',
    NULL,
    1800,
    'published'
  ),
  (
    (SELECT id FROM studio),
    'episode',
    'E=UP Premiere Episode',
    'Pilot episode for Equity Uprise Studio streaming.',
    true,
    'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    NULL,
    1500,
    'published'
  );
