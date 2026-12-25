---
permalink: /miscellaneous/
layout: archive
title: "Miscellaneous"
description: "Miscellaneous — travel map, academic deadlines, and ping pong."
author_profile: true
---

## Academic Countdown {#countdown}

{% assign deadline_data = site.data.deadlines %}
{% if deadline_data and deadline_data.deadlines and deadline_data.deadlines.size > 0 %}
<p class="deadline-source">Upcoming ML, NLP, Speech &amp; Vision deadlines · synced from <a href="{{ deadline_data.source | escape }}">AI Deadlines</a></p>
<ol class="deadline-list">
  {% for d in deadline_data.deadlines %}
  {% assign deadline_url = d.website | default: d.detail_url %}
  <li class="deadline-item">
    <span class="deadline-date">
      <time datetime="{{ d.deadline_utc }}">{{ d.deadline_utc | date: "%b %-d, %Y" }}</time>
      <span class="deadline-time">{{ d.deadline_utc | date: "%H:%M UTC" }}</span>
    </span>
    <span class="deadline-info">
      <span class="deadline-title">{% if deadline_url != "" %}<a href="{{ deadline_url | escape }}" target="_blank" rel="noopener">{{ d.title | escape }}</a>{% else %}{{ d.title | escape }}{% endif %}</span>
      <span class="deadline-desc">{{ d.description | escape }}</span>
    </span>
    <span class="deadline-left" data-deadline="{{ d.deadline_utc }}"></span>
  </li>
  {% endfor %}
</ol>
<p class="deadline-empty" hidden>No upcoming deadlines right now — see <a href="{{ deadline_data.source | escape }}">AI Deadlines</a> for the latest schedule.</p>
{% else %}
<p>See upcoming deadlines on <a href="http://aideadlines.org/?sub=ML,NLP,SP,CV">AI Deadlines</a>.</p>
{% endif %}

## Travel {#travel}

<p>U.S. states I have visited:</p>

{% include us-map.html %}

## Ping Pong {#ping-pong}

- Men's Singles Winner of 2018 Petuum Ping Pong Tournament.
- Men's Doubles Winner of 2018 Petuum Ping Pong Tournament (with [Hong Wu](https://github.com/xunzhang)).
