-- When an entry was last edited, so "Recently logged" can lead with a film that
-- was logged long ago and only watched now.
ALTER TABLE `movies` ADD `updated_at` text;
