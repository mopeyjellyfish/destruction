// All failure values are unitless game parameters. They are not fastener capacities.
//                pull  hit   density (kg/m³, nominal proxy)   pull mode             impact mode
export const response={
 anchor: [Infinity,Infinity,2350,'fixed','fixed'],
 siding: [.29,.33,470,'nail withdrawal','lap split'],
 strip:  [.65,.56,460,'nail withdrawal','batten split'],
 wrap:   [.41,.34,140,'wrap tear','puncture'],
 osb:    [.91,.65,610,'head pull-through','panel edge tear'],
 batt:   [1.15,.71,18,'batt released','batt released'],
 stud:   [1.37,.88,480,'end connection','grain split'],
 plate:  [1.65,1.2,510,'plate lifted','plate split'],
 timber: [1.18,.91,480,'connection slipped','timber split'],
 gypsum: [1.1,.44,710,'paper pull-through','core crack'],
 glass:  [.35,.17,2450,'glazing released','glass fracture'],
 sash:   [1.06,.79,490,'jamb detached','sash failure'],
 rail:   [1.36,.82,1300,'rail detached','rail shear'],
 cabinet:[1.6,1.18,590,'mount released','mount released'],
 cup:    [Infinity,Infinity,300,'shelf released','shelf released'],
 rafter: [1.13,.94,510,'seat withdrawal','tail split'],
 deck:   [.79,.65,800,'deck lifted','deck fracture'],
 trim:   [.41,.39,500,'trim peeled','trim split']
}
