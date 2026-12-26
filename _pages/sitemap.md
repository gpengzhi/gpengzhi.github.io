---
layout: archive
title: "Sitemap"
description: "Index of all pages on Pengzhi Gao's website, plus a link to the XML sitemap."
permalink: /sitemap/
author_profile: true
---

{% include base_path %}

A list of all pages found on the site. For you robots out there, there is an [XML version]({{ base_path }}/sitemap.xml) available for digesting as well.

<h2>Pages</h2>
<ul>
{% for p in site.pages %}
  {% if p.title and p.url != page.url and p.sitemap != false %}
  <li><a href="{{ base_path }}{{ p.url }}">{{ p.title }}</a></li>
  {% endif %}
{% endfor %}
</ul>
