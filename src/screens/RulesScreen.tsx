import React from 'react';
import { Text, View } from 'react-native';
import { ROLE_LIST, Team, TEAM_NAMES } from '../engine/roles';
import { Btn, Bullet, Card, Divider, H1, H2, P, RoleIcon, Row, Screen } from '../ui/components';
import { C, F, teamColor } from '../ui/theme';

const TEAMS: Team[] = ['village', 'wolves', 'solo'];

export function RulesScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen footer={<Btn title="Natrag" kind="ghost" onPress={onBack} />}>
      <H1>Kako se igra</H1>
      <Card>
        <H2 style={{ marginTop: 0 }}>Tijek igre</H2>
        <Bullet><Text style={{ fontFamily: F.black }}>Prva noć:</Text> mobitel ide u krug, svatko okrene kartu svoje uloge i odmah odigra noćni potez.</Bullet>
        <Bullet><Text style={{ fontFamily: F.black }}>Svaka noć:</Text> mobitel ide u krug. Tko ima noćnu sposobnost, koristi je; ostali označe sumnjivca da se po trajanju poteza ništa ne oda. Vukodlaci zajedno biraju žrtvu.</Bullet>
        <Bullet><Text style={{ fontFamily: F.black }}>Jutro:</Text> mobitel objavljuje tko je stradao.</Bullet>
        <Bullet><Text style={{ fontFamily: F.black }}>Dan:</Text> rasprava uživo. Smije se lagati! Uloge s dnevnim sposobnostima (Topnik, Svećenik, Gradonačelnik...) koriste ih u tajnom dnevnom krugu.</Bullet>
        <Bullet><Text style={{ fontFamily: F.black }}>Glasanje:</Text> svaki živi igrač tajno glasa. Objavljuje se samo broj glasova i tko je izbačen, ne i tko je za koga glasao. Kod izjednačenja nitko ne ide.</Bullet>
        <Bullet>Mrtvi šute i ne glasaju.</Bullet>
      </Card>
      <Card>
        <H2 style={{ marginTop: 0 }}>Pobjeda</H2>
        <Bullet color={C.village}>Selo: kad nestanu svi vukodlaci i samostalni ubojice.</Bullet>
        <Bullet color={C.wolves}>Vukodlaci: kad ih je jednako ili više od ostalih (a nema samostalnih ubojica).</Bullet>
        <Bullet color={C.solo}>Samostalne uloge: svaka ima svoj cilj (vidi opis).</Bullet>
        <Bullet color="#F28DB2">Ljubavni par: ako ostanu sami (uz Kupida).</Bullet>
      </Card>
      {TEAMS.map((t) => (
        <View key={t} style={{ gap: 8 }}>
          <Divider label={TEAM_NAMES[t].toUpperCase()} color={teamColor(t)} />
          {ROLE_LIST.filter((r) => r.team === t).map((r) => (
            <Card key={r.id} style={{ padding: 12 }}>
              <Row style={{ alignItems: 'flex-start' }}>
                <RoleIcon id={r.id} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: C.text, fontFamily: F.black, fontSize: 16 }}>{r.name}</Text>
                  <P dim style={{ fontSize: 14, lineHeight: 20 }}>{r.description}</P>
                </View>
              </Row>
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}
