(function () {
  'use strict';
  try {
    window.lampa_settings = window.lampa_settings || {};
    try {
      Object.defineProperty(window.lampa_settings, 'dcma', {
        get: function () { return []; },
        set: function () {},
        configurable: true
      });
      Object.defineProperty(window.lampa_settings, 'lgbt', {
        get: function () { return false; },
        set: function () {},
        configurable: true
      });
    } catch (e) {
      window.lampa_settings.dcma = [];
      window.lampa_settings.lgbt = false;
    }

    function safeFav(type) {
      try {
        var r = Lampa.Favorite.get({ type: type });
        if (Array.isArray(r)) return r;
      } catch (e) {}
      try {
        var full = Lampa.Favorite.full && Lampa.Favorite.full();
        if (full && Array.isArray(full.card) && Array.isArray(full[type])) {
          return full[type].map(function (id) {
            return full.card.find(function (c) { return c && c.id === id; });
          }).filter(Boolean);
        }
      } catch (e) {}
      return [];
    }

    function addBookmarksRow() {
      if (window.__my_bookmarks_row) return;
      if (!window.Lampa || !Lampa.ContentRows || !Lampa.Favorite) return;
      window.__my_bookmarks_row = true;
      Lampa.ContentRows.add({
        name: 'my_bookmarks_home',
        title: 'Закладки',
        index: 0,
        screen: ['main'],
        call: function () {
          var book = safeFav('book');
          var wath = safeFav('wath');
          var seen = {};
          var list = [];
          book.concat(wath).forEach(function (c) {
            if (c && c.id && !seen[c.id]) {
              seen[c.id] = true;
              list.push(c);
            }
          });
          if (!list.length) return;
          return function (call) {
            call({
              results: list.slice(0, 50),
              title: 'Закладки'
            });
          };
        }
      });
    }

    function seedLiveActionOnce() {
      if (window.__seed_live31_started) return;
      if (!window.Lampa || !Lampa.Storage || !Lampa.Favorite || !Lampa.Api) return;
      if (Lampa.Storage.get('seed_live31_v1', false)) return;
      window.__seed_live31_started = true;

      var items = [
        // Первая десятка
        { id: 86248, type: 'tv' },       // Загрузка (Upload)
        { id: 90811, type: 'tv' },       // Авеню 5 (Avenue 5)
        { id: 96580, type: 'tv' },       // Засланец из космоса (Resident Alien)
        { id: 66573, type: 'tv' },       // В лучшем мире (The Good Place)
        { id: 73107, type: 'tv' },       // Барри (Barry)
        { id: 290250, type: 'movie' },   // Славные парни (The Nice Guys)
        { id: 445571, type: 'movie' },   // Ночные игры (Game Night)
        { id: 546554, type: 'movie' },   // Достать ножи (Knives Out)
        { id: 672647, type: 'movie' },   // Карта совершенных мгновений
        { id: 7512, type: 'movie' },     // Идиократия (Idiocracy)
        // Вторая волна (6 отобранных)
        { id: 83631, type: 'tv' },       // Чем мы заняты в тени (2019)
        { id: 241554, type: 'tv' },      // Киллербот (Murderbot, 2025)
        { id: 95396, type: 'tv' },       // Разделение (Severance, 2022)
        { id: 81358, type: 'tv' },       // Посредник (Mr Inbetween, 2018)
        { id: 74577, type: 'tv' },       // Конец ***го мира (2017)
        { id: 587792, type: 'movie' },   // Зависнуть в Палм-Спрингс (2020)
        // Третья волна (15 от субагента)
        { id: 247767, type: 'tv' },      // Киностудия (The Studio, 2025)
        { id: 197548, type: 'tv' },      // Миссис Дэвис (Mrs. Davis, 2023)
        { id: 73157, type: 'tv' },       // Человек будущего (Future Man, 2017)
        { id: 74440, type: 'tv' },       // Харли Квинн (Harley Quinn, 2019)
        { id: 95480, type: 'tv' },       // Медленные лошади (Slow Horses, 2022)
        { id: 208397, type: 'tv' },      // Школьные духи (School Spirits, 2023)
        { id: 117488, type: 'tv' },      // Шершни (Yellowjackets, 2021)
        { id: 158154, type: 'tv' },      // Школа «Разбитое сердце» (2022)
        { id: 840326, type: 'movie' },   // Бессмертный (Sisu, 2022)
        { id: 974635, type: 'movie' },   // Я не киллер (Hit Man, 2023)
        { id: 86838, type: 'movie' },    // Семь психопатов (2012)
        { id: 1084199, type: 'movie' },  // Компаньон (Companion, 2025)
        { id: 513310, type: 'movie' },   // День курка (Boss Level, 2020)
        { id: 1052280, type: 'movie' },  // То, что внутри (2024)
        { id: 567609, type: 'movie' }    // Я иду искать (Ready or Not, 2019)
      ];

      var existing = {};
      safeFav('book').forEach(function (c) {
        if (c && c.id) existing[String(c.id)] = true;
      });
      var todo = items.filter(function (it) { return !existing[String(it.id)]; });
      if (!todo.length) {
        Lampa.Storage.set('seed_live31_v1', true);
        return;
      }

      var idx = 0;
      var added = 0;
      var net = (window.Lampa && Lampa.Reguest) ? new Lampa.Reguest() : null;
      console.log('[seed31] starting todo=' + todo.length);
      function onCard(cur, card) {
        try {
          if (card && card.movie && card.movie.id) card = card.movie;
          if (card && card.id) {
            card.source = 'tmdb';
            Lampa.Favorite.add('book', card, 100);
            added++;
            console.log('[seed31] added ' + cur.type + '/' + cur.id + ' ' + (card.name || card.title || ''));
          } else {
            console.log('[seed31] empty ' + cur.type + '/' + cur.id);
          }
        } catch (e) {
          console.log('[seed31] add err ' + cur.id + ': ' + e);
        }
        setTimeout(next, 180);
      }
      function next() {
        if (idx >= todo.length) {
          console.log('[seed31] done added=' + added);
          if (added >= todo.length - 2) Lampa.Storage.set('seed_live31_v1', true);
          try {
            var act = Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active();
            if (act && act.component === 'main') Lampa.Activity.refresh();
          } catch (e) {}
          return;
        }
        var cur = todo[idx++];
        try {
          if (Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.cub && Lampa.Api.sources.cub.full) {
            Lampa.Api.sources.cub.full({ id: cur.id, method: cur.type, card: { id: cur.id } }, function (data) {
              onCard(cur, data);
            }, function () {
              console.log('[seed31] cub.full err ' + cur.id);
              setTimeout(next, 180);
            });
          } else if (Lampa.Api && Lampa.Api.sources && Lampa.Api.sources.tmdb && Lampa.Api.sources.tmdb.get) {
            Lampa.Api.sources.tmdb.get(cur.type + '/' + cur.id, {}, function (data) {
              onCard(cur, data);
            }, function () {
              console.log('[seed31] tmdb.get err ' + cur.id);
              setTimeout(next, 180);
            });
          } else {
            console.log('[seed31] no api');
            setTimeout(next, 180);
          }
        } catch (e) {
          console.log('[seed31] exc ' + cur.id + ': ' + e);
          setTimeout(next, 180);
        }
      }
      setTimeout(next, 1500);
    }

    if (window.Lampa && Lampa.Storage) {
      if (Lampa.Storage.field('lgbt_content_block')) {
        Lampa.Storage.set('lgbt_content_block', false);
      }
      if (!Lampa.Storage.field('proxy_tmdb')) {
        Lampa.Storage.set('proxy_tmdb', true);
      }
      var plugins = Lampa.Storage.get('plugins', '[]');
      if (Array.isArray(plugins)) {
        var clean = plugins.filter(function (p) {
          var u = (p && p.url ? String(p.url) : '').toLowerCase();
          return u.indexOf('ttps://') !== 0 &&
                 u.indexOf('192.168.0.8:8090/lampa-unblock.js') === -1 &&
                 u.indexOf('gist.githubusercontent.com/natural0101') === -1;
        });
        if (clean.length !== plugins.length) {
          Lampa.Storage.set('plugins', clean);
        }
      }
      addBookmarksRow();
      if (window.appready || (Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active())) {
        seedLiveActionOnce();
      } else {
        if (Lampa.Listener) {
          Lampa.Listener.follow('app', function (e) {
            if (e.type === 'ready') {
              addBookmarksRow();
              seedLiveActionOnce();
            }
          });
        }
        setTimeout(function () {
          addBookmarksRow();
          seedLiveActionOnce();
        }, 2500);
      }
    }
  } catch (e) {}
})();
