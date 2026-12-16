import {
  formatMoney,
  type ProductSeries,
  type ProductSet,
} from '@akknerds/shared';
import { Button, Spinner, useToast, type InputProps } from '@akknerds/ui';
import { useMutation } from '@tanstack/react-query';
import { Wand2 } from 'lucide-react';
import type { ProductFormValues } from '../../pages/admin/product-form-common';
import { ApiError, api } from '@akknerds/api-client';
import { SekPriceField } from './sek-price-field';

type PriceFetchContext = Pick<
  ProductFormValues,
  'category' | 'series' | 'set' | 'cardNumber' | 'language' | 'name'
>;

export function canAutoFetchCardPrice(context: PriceFetchContext): boolean {
  return (
    context.category === 'single-card' &&
    (context.language === 'english' || context.language === 'japanese') &&
    Boolean(context.series && context.set && context.cardNumber.trim())
  );
}

const AUTO_PRICE_TITLE = 'Load Cardmarket trend price via TCGdex (SEK)';
const AUTO_PRICE_DISABLED_HINT =
  'Set series, set, card number and English or Japanese language to auto-load price';

interface SingleCardPriceFieldProps {
  inputProps: InputProps;
  price: string;
  onPriceChange: (price: string) => void;
  context: PriceFetchContext;
  /** Linked Zettle products — price is owned by the POS library. */
  readOnly?: boolean;
}

export function SingleCardPriceField({
  inputProps,
  price,
  onPriceChange,
  context,
  readOnly = false,
}: SingleCardPriceFieldProps) {
  const { toast } = useToast();
  const canFetch = canAutoFetchCardPrice(context);
  const showAutoButton = context.category === 'single-card' && !readOnly;

  const fetchPrice = useMutation({
    mutationFn: () =>
      api.adminFetchCardPrice({
        category: 'single-card',
        series: context.series as ProductSeries,
        set: context.set as ProductSet,
        cardNumber: context.cardNumber.trim(),
        language: 'english',
      }),
    onSuccess: (result) => {
      // API returns SEK öre — show kronor in the form.
      onPriceChange((result.priceCents / 100).toFixed(2));
      toast({
        title: 'Price loaded',
        description: `${result.cardName} — ${formatMoney(result.priceCents)} ungraded`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Could not load price',
        description: error instanceof ApiError ? error.message : 'Please try again.',
        variant: 'error',
      });
    },
  });

  if (!showAutoButton) {
    return (
      <SekPriceField
        inputProps={inputProps}
        price={price}
        onPriceChange={onPriceChange}
        readOnly={readOnly}
      />
    );
  }

  return (
    <SekPriceField
      inputProps={inputProps}
      price={price}
      onPriceChange={onPriceChange}
      readOnly={readOnly}
      trailing={
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-10 shrink-0"
          disabled={!canFetch || fetchPrice.isPending}
          title={canFetch ? AUTO_PRICE_TITLE : AUTO_PRICE_DISABLED_HINT}
          aria-label={AUTO_PRICE_TITLE}
          onClick={() => fetchPrice.mutate()}
        >
          {fetchPrice.isPending ? <Spinner /> : <Wand2 className="size-4" />}
        </Button>
      }
    />
  );
}
