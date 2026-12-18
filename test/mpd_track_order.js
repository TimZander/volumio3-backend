/* eslint-env mocha */
'use strict';

var assert = require('assert');
var trackOrder = require('../app/plugins/music_service/mpd/lib/trackOrder');
var parseTagNumber = trackOrder.parseTagNumber;
var sortByTrackOrder = trackOrder.sortByTrackOrder;

function entry (path, album, track, disc) {
  return { item: path, path: path, album: album, track: track, disc: disc };
}

describe('mpd track order', function () {
  describe('parseTagNumber', function () {
    it('reads plain, zero-padded and "n/total" tags', function () {
      assert.strictEqual(parseTagNumber('3'), 3);
      assert.strictEqual(parseTagNumber('03'), 3);
      assert.strictEqual(parseTagNumber('3/12'), 3);
    });

    it('returns null when there is no number', function () {
      assert.strictEqual(parseTagNumber(''), null);
      assert.strictEqual(parseTagNumber(undefined), null);
      assert.strictEqual(parseTagNumber('A1'), null);
    });
  });

  describe('sortByTrackOrder', function () {
    it('orders an album by track number, not by file name', function () {
      // MPD returns these alphabetically by path.
      var sorted = sortByTrackOrder([
        entry('Album/Alpha.flac', 'Album', '3'),
        entry('Album/Bravo.flac', 'Album', '1'),
        entry('Album/Charlie.flac', 'Album', '10'),
        entry('Album/Delta.flac', 'Album', '2')
      ]);
      assert.deepStrictEqual(sorted, [
        'Album/Bravo.flac', 'Album/Delta.flac', 'Album/Alpha.flac', 'Album/Charlie.flac'
      ]);
    });

    it('orders multi-disc albums by disc, then track', function () {
      var sorted = sortByTrackOrder([
        entry('Album/a.flac', 'Album', '1', '2'),
        entry('Album/b.flac', 'Album', '2', '1'),
        entry('Album/c.flac', 'Album', '1', '1/2')
      ]);
      assert.deepStrictEqual(sorted, ['Album/c.flac', 'Album/b.flac', 'Album/a.flac']);
    });

    it('counts a song without a disc tag as disc 1', function () {
      // MPD itself puts the untagged songs first: 1, 3, 2, 4.
      var sorted = sortByTrackOrder([
        entry('A/z.mp3', 'Album', '1', ''),
        entry('A/x.mp3', 'Album', '3', ''),
        entry('A/y.mp3', 'Album', '2', '1/1'),
        entry('A/w.mp3', 'Album', '4', '1/1')
      ]);
      assert.deepStrictEqual(sorted, ['A/z.mp3', 'A/y.mp3', 'A/x.mp3', 'A/w.mp3']);
    });

    it('merges an album split across folders', function () {
      var sorted = sortByTrackOrder([
        entry('B/aa/a.mp3', 'Album', '2'),
        entry('B/zz/a.mp3', 'Album', '1')
      ]);
      assert.deepStrictEqual(sorted, ['B/zz/a.mp3', 'B/aa/a.mp3']);
    });

    it('keeps albums in the order they first appear', function () {
      var sorted = sortByTrackOrder([
        entry('B/x.flac', 'Beta', '2'),
        entry('A/y.flac', 'Alpha', '1'),
        entry('B/z.flac', 'Beta', '1')
      ]);
      assert.deepStrictEqual(sorted, ['B/z.flac', 'B/x.flac', 'A/y.flac']);
    });

    it('puts untagged songs last, in path order', function () {
      var sorted = sortByTrackOrder([
        entry('Album/z.flac', 'Album', ''),
        entry('Album/y.flac', 'Album', ''),
        entry('Album/x.flac', 'Album', '1')
      ]);
      assert.deepStrictEqual(sorted, ['Album/x.flac', 'Album/y.flac', 'Album/z.flac']);
    });
  });
});
