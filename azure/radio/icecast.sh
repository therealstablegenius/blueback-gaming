#!/bin/sh
# Writes Icecast's settings from the environment, then runs it.
set -eu
: "${SOURCE_PASSWORD:?}" "${ADMIN_PASSWORD:?}"
umask 077
cat > /tmp/icecast.xml <<XML
<icecast>
  <location>Kansas City, Missouri</location>
  <admin>therealhowardrice@gmail.com</admin>
  <hostname>${PUBLIC_HOST:-localhost}</hostname>
  <limits><clients>${MAX_LISTENERS:-100}</clients><sources>1</sources><burst-size>65535</burst-size></limits>
  <authentication>
    <source-password>${SOURCE_PASSWORD}</source-password>
    <admin-user>admin</admin-user><admin-password>${ADMIN_PASSWORD}</admin-password>
  </authentication>
  <listen-socket><port>8000</port></listen-socket>
  <http-headers><header name="Access-Control-Allow-Origin" value="*"/></http-headers>
  <mount type="normal">
    <mount-name>/live.mp3</mount-name>
    <stream-name>Blueback Radio</stream-name>
    <stream-description>Kansas City, Missouri</stream-description>
    <public>0</public>
  </mount>
  <paths>
    <basedir>/usr/share/icecast2</basedir><logdir>/tmp</logdir>
    <webroot>/usr/share/icecast2/web</webroot><adminroot>/usr/share/icecast2/admin</adminroot>
  </paths>
  <logging><accesslog>access.log</accesslog><errorlog>-</errorlog><loglevel>2</loglevel><logsize>2000</logsize><logarchive>0</logarchive></logging>
</icecast>
XML
exec icecast2 -c /tmp/icecast.xml
