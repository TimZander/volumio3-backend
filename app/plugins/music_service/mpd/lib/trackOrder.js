'use strict';

// MPD's "find" returns songs in database order, which is the order of their
// file paths. Unless the files are named with a leading track number, an
// album then plays (and lists) out of order. These helpers put an album's
// songs back in disc and track order.

// Reads the leading number of a Track or Disc tag ("3", "03", "3/12").
// Returns null when the tag holds no number.
function parseTagNumber (value) {
  if (value === undefined || value === null) return null;
  var match = String(value).match(/^\s*(\d+)/);
  return match ? parseInt(match[1], 10) : null;
}

function discNumber (value) {
  var disc = parseTagNumber(value);
  return disc === null ? 1 : disc;
}

function compareNumbers (a, b) {
  if (a === b) return 0;
  // Songs without a number go after the numbered ones.
  if (a === null) return 1;
  if (b === null) return -1;
  return a - b;
}

// entries: [{ item, album, disc, track, path }], where album, disc and track
// are the raw MPD tag values and path is the file path.
// Returns the items: albums keep the order in which they first appear, and
// within an album the songs are sorted by disc (a song without one counts as
// disc 1), then track (songs without one go last), then path.
function sortByTrackOrder (entries) {
  var albumRank = {};
  var nextRank = 0;
  var keyed = entries.map(function (entry, index) {
    var path = entry.path || '';
    var albumKey = entry.album ? 'album:' + entry.album : 'folder:' + path.substring(0, path.lastIndexOf('/'));
    if (!Object.prototype.hasOwnProperty.call(albumRank, albumKey)) {
      albumRank[albumKey] = nextRank++;
    }
    return {
      item: entry.item,
      rank: albumRank[albumKey],
      // MP3s often carry a disc number on only some of an album's songs:
      // a song without one belongs to the first disc, not after the last.
      disc: discNumber(entry.disc),
      track: parseTagNumber(entry.track),
      path: path,
      index: index
    };
  });

  keyed.sort(function (a, b) {
    return (a.rank - b.rank) ||
      compareNumbers(a.disc, b.disc) ||
      compareNumbers(a.track, b.track) ||
      (a.path < b.path ? -1 : a.path > b.path ? 1 : 0) ||
      (a.index - b.index);
  });

  return keyed.map(function (k) { return k.item; });
}

module.exports = {
  parseTagNumber: parseTagNumber,
  sortByTrackOrder: sortByTrackOrder
};
