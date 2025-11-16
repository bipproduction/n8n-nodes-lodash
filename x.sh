#!/bin/bash
TEXT="[TEST]\nHIPMI - Kode ini bersifat RAHASIA dan JANGAN DI BAGIKAN KEPADA SIAPAPUN, termasuk anggota ataupun pengurus HIPMI lainnya.            >> Kode OTP anda: 7657."
NUMBER="628123833845"

sleep 10

curl -G \
  --data-urlencode "nom=$NUMBER" \
  --data-urlencode "text=$TEXT" \
  https://wa.wibudev.com/code

