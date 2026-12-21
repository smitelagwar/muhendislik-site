/**
 * Gömülü 0-PII Gerçek ideCAD v11 (`211280`, Blowfish ECB) Perde (Tip-17) ve
 * Perde Boşluğu (`IDE_DIO_ENTITY`, Tip-18) Kuyruk Şablonları.
 *
 * Kaynak:
 * - Tip-17 Perde (`v11PanelTail`, `2988 B`, tam kayıt `r0=0, ref=0, name="P01"` -> `3125 B`):
 *   canlı ideCAD Statik 11.28'de 0 hatayla soğuk açılışı kanıtlanmış `synth_v11_panel_only_zc.ide11`
 *   (`SHA-256: 1a6f7c1e16f0...`). 0 PII, 0 F9 analiz akışı, 3 boş 4 B zlib alt-akışı.
 * - Tip-18 Perde Boşluğu (`v11DioTail`, `38105 B`, tam kayıt `name="K01"` -> `38246 B`):
 *   canlı ideCAD Statik 11.28'de 0 hatayla soğuk açılışı kanıtlanmış `synth_v11_panel_dio_zc.ide11`
 *   (`SHA-256: d8594f0234d3...`). 0 kullanıcı PII'si, 0 F9 analiz akışı.
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V11_PANEL_TEMPLATE_SIZES = {
  panelTail: 2988,
  dioTail: 38105,
} as const;

/** `v11PanelTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler. */
export const V11_PANEL_TAIL_OFFSETS = {
  /** `u32 loadCount` (`0 -> 1` ve ardından 52 B toprak/su yükü kaydı eklenir). */
  soilLoadCount: 526,
  /**
   * `f64_bf soilEffectiveHeight` (`W2b_pg_4431` ve `p3_v11_p01_edited.ide11trial` round-trip kanıtlı:
   * `4431` toprak yükü varken şablonda `650`, `+52 B` eklendikten sonra `702` ofsetinde kat yüksekliği).
   */
  soilEffectiveHeight: 650,
  /** 3 adet boş zlib alt-akışının `magic` (`formatVersion`) ofsetleri (4431 eklenmeden önce). */
  substreamMagicOffsets: [838, 897, 956] as const,
  /** `ff*8` sentineli. */
  ff8Sentinel: 1346,
  /** `u8 isSubasman` (`ff8 + 8`, `0 | 1`). */
  subasmanFlag: 1354,
  /** `f64_bf widthRawCopy` (`ff8 + 15`, `3 * thicknessM`). */
  widthRawCopy: 1361,
  /** `cp1254_u32_nul groupName` (`ff8 + 105`, şablonda 5 B boş dize `01 00 00 00 00`). */
  groupName: 1451,
  /** Şablondaki boş `groupName` dizesinin bayt uzunluğu (`u32(1) + 0x00`). */
  groupNameEmptyByteLen: 5,
} as const;

/** `v11DioTail` (`tail.byteLength` sonuna göre negatif ofsetler). */
export const V11_DIO_TAIL_REL_END = {
  /** `f64_bf positionOffsetM` (`base - 145 = end - 536`, `positionAlignMode` referansına göre kaçıklık [m]). */
  positionOffset: -536,
  /** `u32 positionAlignMode` (`base - 137 = end - 528`: `0 = sol uç`, `1 = sağ uç`, `2 = merkez`). */
  positionAlignMode: -528,
  /** `f64_bf openingWidthM` (`end - 524`). */
  openingWidth: -524,
  /** `f64_bf openingHeightM` (`end - 516`). */
  openingHeight: -516,
  /** `f64_bf hostThicknessM` (`end - 484`, 1× ham metre). */
  hostThickness: -484,
} as const;

const V11_PANEL_TEMPLATES_B64 = {
  panelTail: `eNpjYGBoaGCAAiYGBgkGBgYjBgYGZgYGhlfCn1VUN6xV27Yzm8FBckEGOs3A4KzOwMAIVc0IxTBdMJoIY2Ba6WEMI7o+kCoY25mB
gcGAgYHheiLCb9hMgdGMDLhcg2w6FsDNwMDg7O8X4ukX6h8ajMGX3Lj7hYv1RykbNG0TIMYxsjOwCTkWZSbmMOAGDlC3a8/ep8hp
wxX5YnbizUevDzaiqwOp+Q8FcEFQEEZEMFBiv8LNTQ2WJWlTHJDC99DG12b8odqiIFuhVmCEoJRoxJfKj7bhegI6O3ikPp1R3XVz
RuQKJqmHM+38K9jkjjBqd72dv3bDLwmQIWwMDAys6B5A8gkjGh8TUKabHaSKkTHAkpmBn4GBgYWBgaFiDiMLw2+IFhaIEZsNUHWB
jRwYrS9P5/ssXVP7BHcuQiQAdDlISIDNxpZ5kNmw0EPmY1OHTwxGT98kyX/629RLMBrDyYzI0cXAiJq0oSQPAwODBig3wBMPA468
TShHYwsVaBphYmBg2KUhVOJdFKV4QJuBYUZFR0bt5MbzMBrDizgLOSwM1NTIiBbA8MDoDYqRVXHYtA8kCStGQOx1R/YoByhN2/7S
5jhnf+XFd7GceiuuzM6XgxUPIDVbIqx66s8n2VfUlCyONljM9el7wAtXAaUl1DKHoeHGKddHNQJiIEVW4btmil5X9oWJJd2+xMG5
eU4ASM7hi7Doysvf7vFOXmsj4jvzJpJGbCzKDUP2IUw9svkwMUZY3ZKSxrfeSSU7SnHvyX+N14T/EOJbhXLFfW5h5hS8LLxO4hvH
OUYc5rBgEYMlAZgZg8EFoHRIak6hNo3sBgYSAT6zRv0z6p+B9A+yHKx2AeVUAMbmqP4=`,
  dioTail: `eNq9nQl4VFWWx19FQMImi3aLiIbFFrWhU3sCpisIiLSj7K0oPbEICUQCyceiwqCDIy6NoLj1dDTaytaDIIjSkbAFkEWboIgs0q2y
CMPaoOy0E9LzXr1Tyf3XPe9UJZH6Pg31r+T8zr3n7ssrwzCmGNVerQ3D8NAb121vrG6XfHujIUdbne540/vv/aJF9psrpzU+3WzD
FYbxM8MwWhiG0dD8RfvfDQzDuML+z9Tv8Vz7txFbXr74dVLkd640DCPJsuxy/fGx50Y+/sqTn7uujOLof+Z/JaWjjMzWb490uYym
hmGED1XkV1xKCR+qGFdhYSwz9Q3DGBUeFzYeMQxjexObbH0+KjwmPN7Sd5h6PcN2KTyxYmxFdoX1yc4mtg3r4+zwaONmwzB2NTEM
l2nCaGTZKaxIGVWQP8H6i6+a2KmwbI0KF+aHR0fou81Pztp/ZCQbhnFHwaX8CaOy3FZyWtppNEGPbvJ4vd6PQ68Xma/SssjPH0It
DlZWVlYeEnXbVCbaIb0DpbdadhrNDMO4Ozwu/Ku7zYzJcmdHQ55kSK/vQ/SvCMqV6ar2dy6wQZGjQvPT665o1t7tTo1+Xi/qbyn5
P4XeR37Oh6yej1k5xUjwVS+OPFTfx+r17ApiFWOr4ERKUkq/gvy8EQVjJmT5FF73JnOeX/TmiG4RZW/ZtlAkRq8X7Z49fOq6DNL1
/Cr94vhLlZWVJ6M6xbpVUqRGUazrkVuDJ4XHV+SPrriUUjDs4Zwsf7ZS0s3XCkP904b2n3f2bti6b8qhUJvTo8av3L8p5EnZ2Pbi
6O9D7XbN75Ha4pio7xg4omTTmZMhtEN6vUgOuvRZTAUm4ovEnFOY0WjX7DWsTkzOx5r4gszt3/7jnyNmHhV19AX1RHyRmAWds98x
mm5kdWJyPtbEF2RS/CUdfUE9EV8kJpYjroxyPsbrSwNNPZLKIlcuuBhx+cX53sD2PTHvpZIk1QKppkoRIT1+783uzmW1gy007WBM
M1giNIP33zJx2pvBeTFhknRMEOo1aXo4JvWcnI6ZXhe+IJMKgKSjL6jXpOnhmE0yi3dOf+E9VsfCWxe+IJPiL+noC+o1aQY5JpYj
roxyPtakGZRiIZUjqaxLaapdM4g5w9UkrlRzJYyLNpfzNWkGW8U2g4Hs2PFgapI937KNNLAL07Ju/5d0fPbh0Pqut+R9Pndl6Nbf
FX79+wa7QwN2vFb8dMb+qN4J9OKS3ilZ81ZEdbJDOtlJpGBzzEGgr0/pfeOkcZ9EdWKSzvmYiC8ccznkF+roC+djIr5wTC52XCw4
HxPxhbPN5TmX/rrwhcsXLnZc+eLyMV5fqipjS11ljKmLXZi6eLi170zfwi0xebtm9/9uPDP17zF5S/pGSA/Z2VjD9Ji/xzFXgk55
uxJ8IZ3zMRFfOOZ+yC/U0RfOx0R84Zhc7LhYcD7WhS9cfnEx5XxPxBcunVz8uVjUNl+sumhVrsbmAk1kyTHLrc4MzM8P2KBOQ19c
d7bTypDHdmy17RjpPkYvtx1DO5xOdq5LUpcIqy2hdR/iVZbQ/uPqRb33TXo1mlZ6v+yGp4/1X/ZWyH5fhu9pCY2bJgViWqSbhBaJ
opH02luDFhzZHxPVK0CnkkQ6ljCyU5MWCZlYknJ/rLeiRb8jMbWAdM7HmrRIyMTSizr6wvlYk1YAmVzsuFhwPtakFUDbXJ5z6a8L
X7h84WLHlS8uH2vZInnFFmmE7Ri2PDmM7rIdQzsuCDDaufYyt0jxDZJ+KUxYsIjhAPQK0DGsZKemYa0+YUEmDnqpiA0CX0jnfKzJ
hAWZONBGHX3hfKzJwByZXOy4WHA+1oUvXH5xMeV8r8nkCdPJxZ+LRW3zhWmSfDFN0pAn2y14MGN/TJO05tCzLdbNPhzV8xidmp4H
wA6nk/3Wl69Jqk/bzZQNAbZhbrRrdmFGo49C5xcv9N3ydGXouYunrDCQfoHRZx85Przw6lMhtMPpZH+Koc2FZCsX+gzo06OPLivm
QFbMiWYF6fieXrh/HojZP1/Xe8uMI8mbopu1je88u+nvq3eFFhd++Mra/l9F9aa2/h7ok0/1O9f2wIbQarBDegfY8ESP/DEebS03
S9zeqKXmNjnoPfFop0ZVO/ctGX2qTf4c7Dxh6+0Fj3wxHn0BlrYXbHq/68LDoW2gj04O/2Z7r/0xHpGeDjrZaSd45I3xaA3k9jbb
0gKIDukYzQLbo41gZ4ytp+i2qTXzDndMJ/+Moe/kqUYs/eCBDl88sDJaU6hmcfr24J0TkretiKlZqCfSaEtM0rH2E5PT68IXso35
dR50Yp4XfEzEF4mJ+cXFgvOxJr6gbS7PufTXpS+YL1J54fIL9YQ6eWwcPGLj0PnojMUZ3spQZc8heQOqNT9dGH13h8/2TF33Qwjt
kP6U7khUSzgSlZqdnR05FmV+8pTdMpjtitnamW2w2TOY/aE5MjCnBuakxVy1MJdTzPVUc3+jxD730ibJMBYnRXJg2l1vWMeLiu2t
mcljl1jDg7avfHHfzNwTUb3/hZPeLkNdmS3pJFu141V4MO6nOl7V9b7lRdfs6nCP/niVO/p3DatFmxve0Hs6XqUeI5sfMxawf5bh
e+5Q1e4Oz1q/R/n38sAXXrj40ZIy0pdOr9/st5OXh76dtu5sp6GuTDMNE3dm77+rzfqMC71f8rRq+lTZQ5+W53xReTJ09YTXrPcF
12+23u9ZeNOptR+eDJ0q/m5G0qbw7dN/FnkfPZ7FdTDBmA7GLAZXVgvndXZ2TreKRal1Xsv82e+T8vLyciOzdODm8vLy46xOBx1I
JzuoJ9JgcMxy61Wlm7+/5kx4FenEJJ3zMRFfOOawWauV/LIsnZyUQXp1X0yd8zERXzgmFzsuFpyPifjS9JGPS3oVfRq1kT6s86/r
G0bmE+37vryo6Airk4+kkx3UE/FFYpLeacev275Y9EMIfeH0uvCFbDeG/EJd8oX0RHzhmFzsuFhwPibiSzIwh3Y0h8pHQwtv+9PB
iYXfsDoxSU8GX0hPxBeOOQ/0Jvl3bDh8el9UJybpnI+J+MIxMUbJoBMzWfCxNnWabHOx42LB+ZhQW3f/hjZFvffFMP/S/MDbU6vV
rzDoxCSd7NQmRhKT9MZ2OtEXTg/XgS9kezjkF+qSL41rECOOycWOiwXnY23auusXd/qx2am/hd6F+pUCOjFJx7aO7CTii8Qk/ezk
nfsKitfH+MLpKXXgC9nG/DoHOjHPCT7WJkbnGF+uF2LB+ZiIL9lQRjvatkugfrUHnZikZ0PZ7ViDGElM0i/Z6URfOL19HfhCtjG/
LoBOzAuCj7WJ0QXGl45CLDgf62Lszc0PuDkMN1aPx5f60E/jOI0bv3Jjyboc12Gbzo2NuHFKXY4ZkMn1u1wfWJf9EbZdXJvOta91
2dZhveDaC67u1kU94uak3FydmzfXZg5bv5Zz2Hjndj/l/CjRecPlGHvHOya9HOO6eMc7l2PMEG9fWsvd6oC4Wx2gM4iwK83p2+2j
e2hnK6OTnTaXb7e6Ie3TbsqbNCIvy+cPaC4Tx2alesG06jLx+0lVf9ew6v/VAWkK4P4Dw3Nzc09EDZV08Xq9XldmrvWq0kfk5i5a
fab/qg9kQLoC4AxxKftQBARSFQCXFepdXsOgu7xLZYBbAXCGnrd3Ikg/8o3Hyrq/yACPAuAMcbEpkQHeuFKgXmuuen0kA3wKgDPU
ecF3SsoiMX84Y5kM8CsAzhCXdaUyIBBXCrhiulwGBNUU2FeESMMLUaivkAFqTeYMoU53k1bKgHRHAF5+Qn2VCAimOmYRB6CUrZYB
7riyiK51oV4mA9SKhobwnhnqa2WAzxGA1+dQXycD/HHFgEvZxzJArWh0ZI40vG9EOt0rWC8D1IrGGRoEOl1E2CAD1IrGGVoOKSN9
owxQKxpniMu6TSIgTa1odAIaDdGJacy6T2SAWtE4QytBp5R9KgPULpMztB9SRvpfZYBakzlDXNZtlgFqKZpvD/RJOwMLlaTTYHyr
CEhXg9zMnjGQRjMJDrxNBqhBvgoAbW1POfCXMsDjWEzx8gHpdLp2uwzwOhZTvMVAOh3H3SEDfI7FFK9DoL5TBvgdiyneFcGs2yUD
1NZ0IZQW3CNDfbcE8KeqxXQeABrD5iQCvpYBailKBk9xxxHB38oAtRRxWcGB98gAn2OXiafMsfjulQF+xy4Tj6tj6donA4KOPRre
H8CUfScD1C6TlnBIw+1TjM1BEeD2OAJwHxLBh2WAGuTh4CkHIP2oDFCDzGUFBz4mA9SR3QFoc87BeUjS6fzkcRmgdpm0fkkarWti
h0P6CRHgUdsiztNnQaeTm9/LAI9jCvC0DKbglAxQ2yLO04MQm1m2floGqKWoCeQ1lwLSz8oAtRRxnnKl65wMCDqOiyivuZSdFwFe
tRTRVgBpuBVQfRnB3Ar4pwxQB16coch1k5OKnjK916ofZYDaFlnruoX/UAxtXT50FQe+JAMCjouCEUP9V3Fg8wSvAFCDfB+zdMYt
FrpkgNoWcXnNpSxJBPjUINNGE5YirnTVlwF+x1VHyiI68Es6HfhNlgFqDL7u3vo43krae/NDGdn21peywHZyUkZjGaDGgDPEZV0T
GZAeF6Bn2y9775u0VNWfn5DRVAT41SBzhn6pWe7ce/LhjKtkgNrhcIa42DSXAd642qJhTNa1kAFqW5QNwxPctMJ5cksZoNYDzhDq
tPvVSgYEHAG4jUY6baNdLQOCjll0gQFQ1l0jAmB5X20tS0PD7KEj6jvtVcfrqwHq6QF+RwAZQp1WHdvKgIAjwGsbQp06/RtkQNAR
QKMK1KktulEGpDkCyBDqj3U0NzONzBQZkO4IoHYfdeoy24kAWN4HQ2XU4ZB+or+5SbokRHp7GeB2BOCeDYI7yABPQgBKQbTCyQCv
FoCGMAbRx7zIAF9CMVAf4uzK/IUMcKzJUUNcKbpZBuhrMj6PFXVqKjrJAH1Nxge4ko4Par1FBuhrMhriUnarDEhPKAX4cNfbRECa
2xHggdY05nm+MsDjmEUIwCB3kQH6ioaPm0SdAL+SAb6EAPgczVQZoK9oaAibENLdMiDg2BbtYPpk0j0yIM0xBRhkApPukwHpjinw
MJ0+6X4RkJ7qGGQEYMoCMkBf0WbbFW2kvW6KOq06BmWAxzGLwjCyQ0CaDPA5poAeFMKlrKsM8DsCaPmSA3eTAc71gAOQfrsMcG6u
adURdRpShiRAIFVfTPFxJKgTIFMGuBMCUEUjvbsM8DhmES1rcll3hwzwOgJoHsCBe8gAn2MWIQAnID1lgD8hAD6jppcMCDgCMAak
08LsnTIgmBCAsoj03jJA3+HMrXbm2tDozR+PzJ/vkgHpzgDbEOpf2YcJ+ogAd6ojgAyhfrt9KuE3MsDtCCBDqHeylxLulgEeRwAZ
Qp3Og/+bDPA6Av4dejTSaYnhHhngcwRgpz8XmpB7ZYDfEYBLCXPhikFfGRBwBOBSAul77BWAfjJAX5OLYLqqq4Dmonl/GZDm2CfT
ogfpxbAYMkAGpCc0ESd9u12KBooAT2pCY1NM2SAZ4E4oi3C1ZbAM8DgGGcdFpNPA67cywOsIwKEj6TR0vE8G+BwBOLrGe1j3ywC/
I4AWZlH/jO4jyICAI+Az6A9I72o34w/IAOea3BX6A7yS9aAMcK5o7Zn+gAC/EwFe53pwabK+TyY9SwY4L6n1a6BdUguRPkwGOC+O
c4CS/MiSWrYMCDgOfrHDwfnBcBngPLI7x8xwSM+RAWmOKZjFjE1Jz5UB6QmNrnHeMEIE+PT9AT4cDHWa4YyUAW5HAM7R8AlpeTJA
31zjo9m4lI2SAb6Ehi3FsDOSLwP8jk0FLo4TgPTRMkBf0dAQ6jTwGiMDgo6APbCHgyO7AhngXNEwBqS/9UQDY+bZcEahCPCnas9V
4E7H/FORgxuoj60GSNID1HrQbEiOdUAD93BIxxHfOBng0Z5tQQCkIKqPlwFe7Z1A/S7U9zFZNEEGOG/30ns6NID6IzJArWhnM5ce
0xmiW16oPyoDAtrrYphFpGOQH5MBQS0ADXEpmCgD0uLaaiy9dYk2ZZNkQHpNNkurLraKgID+Nhft1dBn+FWCpE+WAfrbXHNgOYcD
PC4DPNrLVhwA9SdkgDcuAH5rI+n/KQN82higIQ4wRQb44wJwwX9SBgS0ANpiwRig/l8yIKgtRRwA68FTMiBNG2Q0xAGmyoB0LYB2
mzDICHhaBDD3MjkA6s/IAHdcQebAz8oAj/ZQ8WyoaGX2/RzUn5MBak3mDNFlK9R/LwN82nPXaGgfk7JpMkB/sDvZnuEgAPXnZYD+
YDcaom89QX26DAhqL1uhIbrog/oMGZCmvfDWCAxdBc+4If0FGaDW5Pvt51FgMOm5Fqi/KALg4idniK4NoD5TBri19w/QEN1iQf0l
GeDR3mJBQw8wWfeyDPBqAVhaCID6KzLApw0yGqLYoP6qDPBrg4yGKDaovyYDAtogoyEKMup/kAFB7YnZmAEWPMCI9P+WAWlaANZk
AqD+RxmQHlcWkY5NRZEIgKMn+Jwg+gyffRQdzssAt/biJ2YFAVB/QwZ4tDP9YsgK0nGXtlgG6I+moyEO8KYM8GkBGEwO/JYM8GsB
mEWtU5OtazKo/0kGqDWZDOE0lgO8LQOC2ptECKBFEtTfkQFp2ksmxcxaBcZglgxQa/I5e60CDdHdENRnS4AgnM7J1jyZ0QkwRwao
NXm5vWSAed3om1Lr8gnqc2WAWpNHMimox4yL5skAr/baJBqiCQjqf5YBPu0kkKvJqP+PDIDLt5rH/Vl/AY91i84bZEBAm0XcUgLq
78qAYFyrLZs1Dzg0XwtEABzcKLOHLZjXzzBd5hIZ4Eto5RfnyR/IAL8TQFy7/lAGqEGGxb+QtCi4VAaoQf7DgNK/3vjSnzMEQNWI
TwakxVVMuYFXiQzQD7waMQMvBH8kAuDgBk1j0dBB+M430pfJALW5bsrMMpsyTUWpDFCba/x+IvoMv5+I9OUyQK3JnCH8MibSV8gA
vzYFaIhL2SoZENDWZOwaScfRxmoZENQC0NAHn87SDorLZIBa0W4dNtcyEDO6tjt91NfIALWicYa4UcVaEQDX6CeUbdZ2LJQy1NdJ
AD90mdzTTbiHleyXH/Hk187R8GYp9+CkLTEA65uOmplPcDxUkV9xKWVIeGJFllqb6bo2DhOH95+lneWsv6LqC5QisK+ygg23Zi3o
ZRxbuf5Hz7i+5jdwGfSVVdW+uqrQyuXmM7575obS5T/vNvDnL3V76Uj56/uK2l4zLdcL20czI49MdV1pNGjZfWxeON/gX7mD3/mk
5KZRr3a9q7zowZ7Tzh9+I7x7/7G1T1rPgu0ytGefvkOH5+SGJ+SP7zI8ryByMKVH16H9xhaMGBsenXJnXn7OuKF5w3N6dO9p/0gZ
OD48Pm9Uitud0jNnTM7onFgjpnPK93W5qm2M0ZNq4R8u++m2rupfImYpMa7TP6SfLpcryzTSesmKwz27/XCdaWxLxoFHj1W++5CL
MtcUW3zZatG15xp+ZqHr7gPrEbw9+t47qM+9g/sOHhj7/v9f/wItmojn`,
} as const;

export type V11PanelTemplateKey = keyof typeof V11_PANEL_TEMPLATES_B64;

const cache: Partial<Record<V11PanelTemplateKey, Uint8Array>> = {};

export function loadV11PanelTemplate(key: V11PanelTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V11_PANEL_TEMPLATES_B64[key]));
    const expected = V11_PANEL_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v11 perde/boşluk şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
